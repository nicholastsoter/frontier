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

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.06, green: 0.12, blue: 0.16, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { webView.isInspectable = true } // Safari > Develop menu can inspect the game
        #endif
        webView.load(URLRequest(url: URL(string: "frontier://game/index.html")!))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    /// Receives haptic requests from js/audio.js.
    final class Coordinator: NSObject, WKScriptMessageHandler {
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let kind = message.body as? String else { return }
            switch kind {
            case "light": UIImpactFeedbackGenerator(style: .light).impactOccurred()
            case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            default: break
            }
        }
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
