import SwiftUI
import UIKit
import WebKit

/// Full-screen web view that runs the game from the files in the app's "Web" folder.
/// The game is plain HTML/CSS/JS, so editing Web/ and pressing Run is the whole workflow.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        // Serve the bundled files from a fixed address (frontier://game/...) so the
        // game's save data in localStorage always lands in the same place.
        config.setURLSchemeHandler(BundleSchemeHandler(), forURLScheme: "frontier")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "haptic")
        config.userContentController.add(context.coordinator, name: "store")
        // Hand the game the saves this app has kept, before any of the game's own code runs (see Web/js/native_store.js).
        let handoff = WKUserScript(source: "window.__nativeStore = \(SaveVault.shared.json());", injectionTime: .atDocumentStart, forMainFrameOnly: true)
        config.userContentController.addUserScript(handoff)

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.06, green: 0.12, blue: 0.16, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsLinkPreview = false
        webView.allowsBackForwardNavigationGestures = false
        #if DEBUG
        if #available(iOS 16.4, *) { webView.isInspectable = true } // Safari > Develop menu can inspect the game
        #endif
        webView.load(URLRequest(url: GameView.home))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    static let home = URL(string: "frontier://game/index.html")!

    /// Receives haptic requests from js/audio.js and save copies from js/native_store.js, and keeps the web view on the game.
    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            if message.name == "store" {
                guard let body = message.body as? [String: Any], let key = body["key"] as? String else { return }
                SaveVault.shared.put(key: key, value: body["value"] as? String)
                return
            }
            guard let kind = message.body as? String else { return }
            switch kind {
            case "light": UIImpactFeedbackGenerator(style: .light).impactOccurred()
            case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            default: break
            }
        }

        /// The app only ever shows its own bundled game. Anything that tries to go elsewhere is refused, so the app never opens the network.
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let scheme = navigationAction.request.url?.scheme?.lowercased() ?? ""
            decisionHandler(scheme == "frontier" || scheme == "about" ? .allow : .cancel)
        }

        /// iOS can shut the web view's process down when memory is short, which leaves a blank screen. Start the game again; the save is intact.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.load(URLRequest(url: GameView.home))
        }
    }
}

/// The app's own copy of everything the game saves.
/// The game writes its save to the web view's storage; each write is also sent here and kept as a file in Application Support,
/// which iOS includes in device backups and does not clear to free space. On launch the copies are handed back to the game.
final class SaveVault {
    static let shared = SaveVault()
    private let queue = DispatchQueue(label: "frontier.savevault")
    private let folder: URL

    private init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first ?? FileManager.default.temporaryDirectory
        folder = base.appendingPathComponent("FrontierSaves", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    }

    /// Only plain key names become file names: letters, digits, dot, dash and underscore.
    private func file(for key: String) -> URL? {
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-")
        guard !key.isEmpty, key.count <= 80, key.hasPrefix("frontier"), key.unicodeScalars.allSatisfy({ allowed.contains($0) }) else { return nil }
        return folder.appendingPathComponent(key + ".txt")
    }

    /// Writes one saved value, or removes it when the game deletes its save. Done off the main thread, and atomically, so a crash cannot leave half a file.
    func put(key: String, value: String?) {
        guard let url = file(for: key) else { return }
        queue.async {
            if let value = value { try? Data(value.utf8).write(to: url, options: .atomic) }
            else { try? FileManager.default.removeItem(at: url) }
        }
    }

    /// Every kept value as one JSON object, ready to be placed in the page. "{}" when there is nothing yet.
    func json() -> String {
        var all: [String: String] = [:]
        queue.sync {
            let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
            for url in files where url.pathExtension == "txt" {
                if let data = try? Data(contentsOf: url), let text = String(data: data, encoding: .utf8) {
                    all[url.deletingPathExtension().lastPathComponent] = text
                }
            }
        }
        guard let data = try? JSONSerialization.data(withJSONObject: all, options: []), let text = String(data: data, encoding: .utf8) else { return "{}" }
        // U+2028 and U+2029 are legal in JSON but end a line in JavaScript source.
        return text.replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    }
}

/// Answers frontier://game/<path> with the matching file from the app bundle.
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    private static let mimeTypes: [String: String] = [
        "html": "text/html; charset=utf-8", "css": "text/css; charset=utf-8", "js": "text/javascript; charset=utf-8",
        "json": "application/json", "png": "image/png", "jpg": "image/jpeg", "svg": "image/svg+xml",
        "mp3": "audio/mpeg", "wav": "audio/wav", "woff2": "font/woff2",
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { task.didFailWithError(URLError(.badURL)); return }
        var path = url.path
        while path.hasPrefix("/") { path.removeFirst() }
        if path.isEmpty { path = "index.html" }
        guard !path.contains(".."), let fileURL = locate(path), let data = try? Data(contentsOf: fileURL) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        let mime = Self.mimeTypes[fileURL.pathExtension.lowercased()] ?? "application/octet-stream"
        let headers = ["Content-Type": mime, "Content-Length": String(data.count), "Cache-Control": "no-cache"]
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    /// Looks in the bundled Web folder first, then falls back to a flat bundle layout.
    private func locate(_ path: String) -> URL? {
        guard let root = Bundle.main.resourceURL else { return nil }
        let fm = FileManager.default
        let candidates = [root.appendingPathComponent("Web").appendingPathComponent(path), root.appendingPathComponent(path),
                          root.appendingPathComponent((path as NSString).lastPathComponent)]
        return candidates.first { fm.fileExists(atPath: $0.path) }
    }
}
