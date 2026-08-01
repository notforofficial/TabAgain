import AppKit
import EdgeReadingSessionCore
import SwiftUI

private struct TabAgainCommands: Commands {
    @AppStorage("appLanguage") private var appLanguageRawValue = AppLanguage.system.rawValue
    let viewModel: AppViewModel

    private var localization: AppLocalization {
        AppLocalization(language: AppLanguage(rawValue: appLanguageRawValue) ?? .system)
    }

    var body: some Commands {
        CommandGroup(replacing: .appSettings) {
            Button(localization.text("Settings")) {
                viewModel.presentSettings()
            }
            .keyboardShortcut(",", modifiers: .command)
        }

        CommandGroup(replacing: .help) {
            Button(localization.text("Check for Updates")) {
                openWebPage("https://github.com/notforofficial/TabAgain/releases/latest")
            }

            Button(localization.text("TabAgain on GitHub")) {
                openWebPage("https://github.com/notforofficial/TabAgain")
            }
        }
    }

    private func openWebPage(_ address: String) {
        guard let url = URL(string: address) else { return }
        NSWorkspace.shared.open(url)
    }
}

@main
struct EdgeReadingSessionApp: App {
    @StateObject private var viewModel = AppViewModel()

    var body: some Scene {
        WindowGroup {
            ContentView(viewModel: viewModel)
        }
        .defaultSize(width: 1220, height: 820)
        .commands {
            CommandGroup(replacing: .newItem) {}
            TabAgainCommands(viewModel: viewModel)
        }
    }
}
