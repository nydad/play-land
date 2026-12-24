import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            // 위쪽 상태 막대 자리는 게임 바탕색으로 비워 두고 게임은 그 아래에서 시작한다.
            // 아래쪽 홈 막대 자리는 게임이 env(safe-area-inset-bottom) 으로 직접 비운다.
            CapacitorView()
                .ignoresSafeArea(.all, edges: [.horizontal, .bottom])
                .background(Color(red: 0x26 / 255, green: 0x23 / 255, blue: 0x40 / 255).ignoresSafeArea())
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
