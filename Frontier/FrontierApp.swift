import SwiftUI

@main
struct FrontierApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
                .background(Color(red: 0.06, green: 0.12, blue: 0.16))
        }
    }
}
