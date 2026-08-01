import AppKit
import EdgeReadingSessionCore
import Foundation

enum SavedSessionDetailState: Equatable {
    case none
    case loaded(SavedSession)
    case failed(String)
}

struct AppOutputSheet: Identifiable, Equatable {
    let id = UUID()
    let title: String
    let text: String
}

private enum ScriptOutputPresentation {
    case status(successMessage: String, restoreVerb: String? = nil)
    case preview(title: String, successMessage: String)
}

@MainActor
final class AppViewModel: ObservableObject {
    @Published var sessionName: String = ""
    @Published var edgeWindows: [EdgeWindowSummary] = []
    @Published var selectedEdgeWindowIndices: Set<Int> = []
    @Published var sessions: [SessionListItem] = []
    @Published var selectedSessionID: String?
    @Published var selectedSessionDetail: SavedSessionDetailState = .none
    @Published var selectedSavedTabIDs: Set<SavedTabID> = []
    @Published var skipAlreadyOpen: Bool = false
    @Published var windowPlacement: RestoreCommandArguments.WindowPlacement = .currentScreen
    @Published var activeTabsOnly: Bool = false
    @Published var restoreDelaySeconds: Int = 0
    @Published var appLanguage: AppLanguage = .system
    @Published var statusMessage: String = "Ready."
    @Published var outputSheet: AppOutputSheet?
    @Published var isRunning: Bool = false

    let storagePaths: AppStoragePaths

    private let sessionStore: SessionStore
    private let scriptRunner = ScriptRunner()
    private let scripts: ScriptLocations?
    private let userDefaults: UserDefaults

    var selectedSession: SessionListItem? {
        sessions.first { $0.id == selectedSessionID }
    }

    var selectedSavedTabCount: Int {
        selectedSavedTabIDs.count
    }

    var localization: AppLocalization {
        AppLocalization(language: appLanguage)
    }

    init(userDefaults: UserDefaults = .standard) {
        self.userDefaults = userDefaults
        let initialLanguage = userDefaults.string(forKey: SettingsKey.appLanguage)
            .flatMap(AppLanguage.init(rawValue:)) ?? .system
        appLanguage = initialLanguage
        let initialLocalization = AppLocalization(language: initialLanguage)
        statusMessage = initialLocalization.text("Ready.")

        do {
            let paths = try AppStoragePaths.defaultPaths()
            try paths.ensureDirectories()
            storagePaths = paths
            sessionStore = SessionStore(sessionsDirectory: paths.sessionsDirectory)
        } catch {
            let fallback = URL(fileURLWithPath: NSTemporaryDirectory(), isDirectory: true)
                .appendingPathComponent("Edge Reading Session", isDirectory: true)
            storagePaths = AppStoragePaths(applicationSupportDirectory: fallback)
            try? storagePaths.ensureDirectories()
            sessionStore = SessionStore(sessionsDirectory: storagePaths.sessionsDirectory)
            statusMessage = initialLocalization.text("Could not prepare Application Support storage.")
            outputSheet = AppOutputSheet(
                title: initialLocalization.text("Storage Error"),
                text: initialLocalization.text(
                    "Could not prepare Application Support storage: %@",
                    error.localizedDescription
                )
            )
        }

        scripts = ScriptLocator.locate()
        if scripts == nil {
            statusMessage = initialLocalization.text("Scripts are not available.")
        }

        loadRestoreDefaults()
        refreshSessions()
    }

    func refreshSessions(selectNewestIfNeeded: Bool = true) {
        sessions = sessionStore.listSessions()
        let previousID = selectedSessionID
        if selectedSessionID == nil, selectNewestIfNeeded {
            selectedSessionID = sessions.first?.id
        } else if selectedSessionID != nil, sessions.contains(where: { $0.id == selectedSessionID }) == false {
            selectedSessionID = selectNewestIfNeeded ? sessions.first?.id : nil
        }
        loadSelectedSessionDetails(resetTabSelection: selectedSessionID != previousID)
    }

    func selectSession(id: String?) {
        guard selectedSessionID != id else { return }
        selectedSessionID = id
        loadSelectedSessionDetails(resetTabSelection: true)
    }

    func revealSessionsFolder() {
        NSWorkspace.shared.open(storagePaths.sessionsDirectory)
    }

    func revealLogsFolder() {
        NSWorkspace.shared.open(storagePaths.logsDirectory)
    }

    func revealTemporarySessionsFolder() {
        NSWorkspace.shared.open(storagePaths.temporarySessionsDirectory)
    }

    func clearTemporarySessions() {
        do {
            let fileManager = FileManager.default
            let items = try fileManager.contentsOfDirectory(
                at: storagePaths.temporarySessionsDirectory,
                includingPropertiesForKeys: nil
            )
            for item in items {
                try fileManager.removeItem(at: item)
            }
            try fileManager.createDirectory(at: storagePaths.temporarySessionsDirectory, withIntermediateDirectories: true)
            statusMessage = localization.text("Cleared temporary sessions.")
        } catch {
            statusMessage = localization.text("Could not clear temporary sessions.")
            outputSheet = AppOutputSheet(
                title: localization.text("Clear Temporary Sessions Failed"),
                text: localization.text("Could not clear temporary sessions: %@", error.localizedDescription)
            )
        }
    }

    func moveSessionToTrash(_ session: SessionListItem) {
        do {
            let sessionURL = try SessionDeletionValidator.validatedSessionFile(
                session.url,
                sessionsDirectory: storagePaths.sessionsDirectory
            )

            var trashedURL: NSURL?
            try FileManager.default.trashItem(at: sessionURL, resultingItemURL: &trashedURL)

            if selectedSessionID == session.id {
                selectedSessionID = nil
                selectedSessionDetail = .none
                selectedSavedTabIDs = []
            }

            refreshSessions(selectNewestIfNeeded: false)
            statusMessage = localization.text("Moved session to Trash: %@", session.fileName)
        } catch {
            statusMessage = localization.text("Could not move session to Trash.")
            outputSheet = AppOutputSheet(
                title: localization.text("Delete Session Failed"),
                text: localization.text(
                    "Could not move %@ to Trash: %@",
                    session.fileName,
                    error.localizedDescription
                )
            )
        }
    }

    func openAutomationSettings() {
        if let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation") {
            NSWorkspace.shared.open(url)
        }
    }

    func setAppLanguage(_ value: AppLanguage) {
        appLanguage = value
        userDefaults.set(value.rawValue, forKey: SettingsKey.appLanguage)
        statusMessage = localization.text("Ready.")
    }

    func setDefaultSkipAlreadyOpen(_ value: Bool) {
        skipAlreadyOpen = value
        userDefaults.set(value, forKey: SettingsKey.defaultSkipAlreadyOpen)
    }

    func setDefaultWindowPlacement(_ value: RestoreCommandArguments.WindowPlacement) {
        windowPlacement = value
        userDefaults.set(value.rawValue, forKey: SettingsKey.defaultWindowPlacement)
    }

    func setDefaultActiveOnlyFullRestore(_ value: Bool) {
        activeTabsOnly = value
        userDefaults.set(value, forKey: SettingsKey.defaultActiveOnlyFullRestore)
    }

    func setDefaultRestoreDelaySeconds(_ value: Int) {
        let allowedValues = [0, 1, 3, 5]
        let sanitizedValue = allowedValues.contains(value) ? value : 0
        restoreDelaySeconds = sanitizedValue
        userDefaults.set(sanitizedValue, forKey: SettingsKey.defaultRestoreDelaySeconds)
    }

    func saveCurrentSession() {
        guard let scripts else {
            statusMessage = localization.text("Scripts are not available.")
            return
        }
        guard selectedEdgeWindowIndices.isEmpty == false else {
            statusMessage = localization.text("Select one or more Edge windows before saving.")
            return
        }

        let selectedWindows = edgeWindows.filter { selectedEdgeWindowIndices.contains($0.windowIndex) }
        let windowCount = selectedWindows.count
        let arguments = SaveCommandArguments.build(
            selectedWindows: selectedWindows,
            sessionName: sessionName
        )
        runScript(
            scripts.saveScript,
            arguments: arguments,
            refreshAfterSuccess: true,
            presentation: .status(
                successMessage: localization.text("Saved %d selected window(s).", windowCount)
            )
        )
    }

    func refreshEdgeWindows() {
        guard let scripts else {
            statusMessage = localization.text("Scripts are not available.")
            return
        }

        isRunning = true
        statusMessage = localization.text("Refreshing current Edge windows...")

        let sessionsPath = storagePaths.sessionsDirectory.path
        let logsPath = storagePaths.logsDirectory.path
        let runner = scriptRunner
        let script = scripts.saveScript

        Task {
            let result: Result<ScriptResult, Error> = await Task.detached {
                do {
                    let output = try await runner.run(
                        executableURL: script,
                        arguments: ["--list-windows"],
                        environment: [
                            "EDGE_READING_SESSION_SESSIONS_DIR": sessionsPath,
                            "EDGE_READING_SESSION_LOGS_DIR": logsPath
                        ]
                    )
                    return .success(output)
                } catch {
                    return .failure(error)
                }
            }.value

            switch result {
            case .success(let scriptResult):
                if scriptResult.succeeded {
                    do {
                        let windowList = try EdgeWindowList.decode(from: Data(scriptResult.stdout.utf8))
                        edgeWindows = windowList.windows.sorted { $0.windowIndex < $1.windowIndex }
                        selectedEdgeWindowIndices = Set(edgeWindows.map(\.windowIndex))
                        statusMessage = localization.text("Loaded %d Edge window(s).", edgeWindows.count)
                    } catch {
                        edgeWindows = []
                        selectedEdgeWindowIndices = []
                        statusMessage = localization.text("Could not parse Edge window list JSON.")
                        outputSheet = AppOutputSheet(
                            title: localization.text("Window List Error"),
                            text: localization.text(
                                "Could not parse Edge window list JSON: %@\n\n%@",
                                error.localizedDescription,
                                scriptResult.combinedOutput
                            )
                        )
                    }
                } else {
                    edgeWindows = []
                    selectedEdgeWindowIndices = []
                    statusMessage = localization.text(
                        "Refresh failed with exit code %d.",
                        scriptResult.exitCode
                    )
                    outputSheet = AppOutputSheet(
                        title: localization.text("Refresh Failed"),
                        text: localization.text(
                            "Command failed with exit code %d.",
                            scriptResult.exitCode
                        ) + "\n\n" + scriptResult.combinedOutput
                    )
                }
            case .failure(let error):
                edgeWindows = []
                selectedEdgeWindowIndices = []
                statusMessage = compactStatus(
                    localization.text("Could not run script: %@", error.localizedDescription),
                    fallback: localization.text("Could not run script.")
                )
            }

            isRunning = false
        }
    }

    func selectAllEdgeWindows() {
        selectedEdgeWindowIndices = Set(edgeWindows.map(\.windowIndex))
    }

    func selectNoEdgeWindows() {
        selectedEdgeWindowIndices = []
    }

    func isEdgeWindowSelected(_ window: EdgeWindowSummary) -> Bool {
        selectedEdgeWindowIndices.contains(window.windowIndex)
    }

    func setEdgeWindow(_ window: EdgeWindowSummary, isSelected: Bool) {
        if isSelected {
            selectedEdgeWindowIndices.insert(window.windowIndex)
        } else {
            selectedEdgeWindowIndices.remove(window.windowIndex)
        }
    }

    func selectAllSavedTabs() {
        guard case .loaded(let session) = selectedSessionDetail else { return }
        selectedSavedTabIDs = Set(session.allTabIDs)
    }

    func selectNoSavedTabs() {
        selectedSavedTabIDs = []
    }

    func isSavedTabSelected(_ tabID: SavedTabID) -> Bool {
        selectedSavedTabIDs.contains(tabID)
    }

    func setSavedTab(_ tabID: SavedTabID, isSelected: Bool) {
        if isSelected {
            selectedSavedTabIDs.insert(tabID)
        } else {
            selectedSavedTabIDs.remove(tabID)
        }
    }

    func previewSelectedSession() {
        guard let selectedSession else {
            statusMessage = localization.text("Select a session to preview.")
            return
        }
        guard let scripts else {
            statusMessage = localization.text("Scripts are not available.")
            return
        }

        let arguments = RestoreCommandArguments.build(
            sessionPath: selectedSession.url.path,
            dryRun: true,
            skipAlreadyOpen: skipAlreadyOpen,
            windowPlacement: windowPlacement,
            activeTabsOnly: activeTabsOnly,
            delaySeconds: restoreDelaySeconds
        )
        let restoreMode = localization.text(activeTabsOnly ? "active tabs only" : "all tabs")
        let placement = localizedWindowPlacement(windowPlacement)
        let prefix = """
        \(localization.text("Restore mode: %@", restoreMode))
        \(localization.text("Window placement: %@", placement))
        \(localization.text("Delay between restored tabs: %d second(s)", restoreDelaySeconds))

        """

        runScript(
            scripts.restoreScript,
            arguments: arguments,
            refreshAfterSuccess: false,
            outputPrefix: prefix,
            presentation: .preview(
                title: localization.text("Preview Selected Session"),
                successMessage: localization.text("Preview ready.")
            )
        )
    }

    func restoreSelectedSession() {
        guard let selectedSession else {
            statusMessage = localization.text("Select a session to restore.")
            return
        }
        guard let scripts else {
            statusMessage = localization.text("Scripts are not available.")
            return
        }

        let arguments = RestoreCommandArguments.build(
            sessionPath: selectedSession.url.path,
            skipAlreadyOpen: skipAlreadyOpen,
            windowPlacement: windowPlacement,
            activeTabsOnly: activeTabsOnly,
            delaySeconds: restoreDelaySeconds
        )

        runScript(
            scripts.restoreScript,
            arguments: arguments,
            refreshAfterSuccess: true,
            presentation: .status(
                successMessage: localization.text("Restore completed."),
                restoreVerb: "Restored"
            )
        )
    }

    func previewSelectedTabs() {
        runSelectedTabs(dryRun: true)
    }

    func openSelectedTabs() {
        runSelectedTabs(dryRun: false)
    }

    private func loadSelectedSessionDetails(resetTabSelection: Bool) {
        if resetTabSelection {
            selectedSavedTabIDs = []
        }

        guard let selectedSession else {
            selectedSessionDetail = .none
            return
        }

        do {
            let data = try Data(contentsOf: selectedSession.url)
            selectedSessionDetail = .loaded(try SavedSession.decode(from: data))
        } catch {
            selectedSessionDetail = .failed(error.localizedDescription)
        }
    }

    private func loadRestoreDefaults() {
        skipAlreadyOpen = userDefaults.bool(forKey: SettingsKey.defaultSkipAlreadyOpen)
        if let rawWindowPlacement = userDefaults.string(forKey: SettingsKey.defaultWindowPlacement),
           let savedWindowPlacement = RestoreCommandArguments.WindowPlacement(argumentValue: rawWindowPlacement) {
            windowPlacement = savedWindowPlacement
        } else if userDefaults.bool(forKey: SettingsKey.defaultIgnoreBounds) {
            windowPlacement = .currentScreen
        } else {
            windowPlacement = .currentScreen
        }
        activeTabsOnly = userDefaults.bool(forKey: SettingsKey.defaultActiveOnlyFullRestore)

        let delay = userDefaults.object(forKey: SettingsKey.defaultRestoreDelaySeconds) as? Int ?? 0
        setDefaultRestoreDelaySeconds(delay)
    }

    private func runSelectedTabs(dryRun: Bool) {
        guard let scripts else {
            statusMessage = localization.text("Scripts are not available.")
            return
        }
        guard case .loaded(let session) = selectedSessionDetail else {
            statusMessage = localization.text("Select a readable saved session first.")
            return
        }
        guard selectedSavedTabIDs.isEmpty == false else {
            statusMessage = localization.text("Select one or more saved tabs first.")
            return
        }

        do {
            let selectedTabCount = selectedSavedTabIDs.count
            let filteredURL = try TemporarySelectedSessionWriter.write(
                session: session,
                selectedTabIDs: selectedSavedTabIDs,
                to: storagePaths.temporarySessionsDirectory
            )
            let arguments = RestoreCommandArguments.buildForSelectedTabs(
                sessionPath: filteredURL.path,
                dryRun: dryRun,
                skipAlreadyOpen: skipAlreadyOpen,
                windowPlacement: windowPlacement,
                delaySeconds: restoreDelaySeconds
            )
            let actionText = localization.text(
                dryRun ? "Previewing selected tabs only." : "Opening selected tabs only."
            )
            let prefix = """
            \(actionText)
            \(localization.text("Temporary filtered session (removed after command): %@", filteredURL.path))

            """
            runScript(
                scripts.restoreScript,
                arguments: arguments,
                refreshAfterSuccess: false,
                outputPrefix: prefix,
                cleanupURLs: [filteredURL],
                presentation: dryRun
                    ? .preview(
                        title: localization.text("Preview Selected Tabs"),
                        successMessage: localization.text("Preview ready.")
                    )
                    : .status(
                        successMessage: localization.text("Opened %d selected tab(s).", selectedTabCount),
                        restoreVerb: "Opened"
                    )
            )
        } catch {
            statusMessage = localization.text("Could not prepare selected-tab restore file.")
            outputSheet = AppOutputSheet(
                title: localization.text("Selected Tabs Error"),
                text: localization.text(
                    "Could not prepare selected-tab restore file: %@",
                    error.localizedDescription
                )
            )
        }
    }

    private func runScript(
        _ script: URL,
        arguments: [String],
        refreshAfterSuccess: Bool,
        outputPrefix: String = "",
        cleanupURLs: [URL] = [],
        presentation: ScriptOutputPresentation
    ) {
        isRunning = true
        statusMessage = localization.text("Running %@...", script.lastPathComponent)

        let sessionsPath = storagePaths.sessionsDirectory.path
        let logsPath = storagePaths.logsDirectory.path
        let runner = scriptRunner

        Task {
            let result: Result<ScriptResult, Error> = await Task.detached {
                do {
                    let output = try await runner.run(
                        executableURL: script,
                        arguments: arguments,
                        environment: [
                            "EDGE_READING_SESSION_SESSIONS_DIR": sessionsPath,
                            "EDGE_READING_SESSION_LOGS_DIR": logsPath
                        ]
                    )
                    return .success(output)
                } catch {
                    return .failure(error)
                }
            }.value

            switch result {
            case .success(let scriptResult):
                let commandOutput = scriptResult.combinedOutput.isEmpty
                    ? localization.text("Done.")
                    : scriptResult.combinedOutput
                let fullOutput = outputPrefix + commandOutput
                if scriptResult.succeeded == false {
                    statusMessage = localization.text(
                        "Command failed with exit code %d.",
                        scriptResult.exitCode
                    )
                    outputSheet = AppOutputSheet(
                        title: localization.text("Command Failed"),
                        text: localization.text(
                            "Command failed with exit code %d.",
                            scriptResult.exitCode
                        ) + "\n\n" + fullOutput
                    )
                } else {
                    switch presentation {
                    case .status(let successMessage, let restoreVerb):
                        if fullOutput.contains("Failed:") {
                            statusMessage = localization.text("Completed with restore failures.")
                            outputSheet = AppOutputSheet(
                                title: localization.text("Restore Warnings"),
                                text: fullOutput
                            )
                        } else if let restoreVerb,
                                  let restoreSummary = RestoreOutputSummary.parse(fullOutput) {
                            statusMessage = localizedRestoreStatus(
                                restoreSummary,
                                verb: restoreVerb
                            )
                        } else {
                            statusMessage = successMessage
                        }
                    case .preview(let title, let successMessage):
                        statusMessage = successMessage
                        outputSheet = AppOutputSheet(title: title, text: fullOutput)
                    }
                    if refreshAfterSuccess {
                        refreshSessions()
                    }
                }
            case .failure(let error):
                statusMessage = compactStatus(
                    localization.text("Could not run script: %@", error.localizedDescription),
                    fallback: localization.text("Could not run script.")
                )
            }

            let cleanupErrors = cleanupURLs.compactMap { url -> String? in
                do {
                    try FileManager.default.removeItem(at: url)
                    return nil
                } catch {
                    return "\(url.lastPathComponent): \(error.localizedDescription)"
                }
            }
            if cleanupErrors.isEmpty == false {
                let warning = localization.text(
                    "Temporary session cleanup failed:\n%@",
                    cleanupErrors.joined(separator: "\n")
                )
                if let currentSheet = outputSheet {
                    outputSheet = AppOutputSheet(
                        title: currentSheet.title,
                        text: currentSheet.text + "\n\n" + warning
                    )
                } else {
                    outputSheet = AppOutputSheet(
                        title: localization.text("Temporary File Cleanup Failed"),
                        text: warning
                    )
                }
                statusMessage = localization.text("Command finished, but temporary cleanup failed.")
            }

            isRunning = false
        }
    }

    private func localizedWindowPlacement(
        _ placement: RestoreCommandArguments.WindowPlacement
    ) -> String {
        switch placement {
        case .currentScreen:
            localization.text("Current screen")
        case .savedBounds:
            localization.text("Saved window positions")
        case .mainDisplay:
            localization.text("Main display")
        }
    }

    private func localizedRestoreStatus(
        _ summary: RestoreOutputSummary,
        verb: String
    ) -> String {
        var message = localization.text(
            "%@ %d/%d tab(s) in %d window(s).",
            localization.text(verb),
            summary.restoredTabs,
            summary.totalTabs,
            summary.restoredWindows
        )
        if summary.skippedDuplicates > 0 {
            message += " " + localization.text(
                "Skipped %d duplicate(s).",
                summary.skippedDuplicates
            )
        }
        return message
    }

    private func compactStatus(_ text: String, fallback: String) -> String {
        let firstLine = text
            .split(whereSeparator: \.isNewline)
            .map { String($0).trimmingCharacters(in: .whitespacesAndNewlines) }
            .first { $0.isEmpty == false }

        guard let firstLine, firstLine.isEmpty == false else {
            return fallback
        }

        if firstLine.count > 140 {
            return String(firstLine.prefix(137)) + "..."
        }

        return firstLine
    }
}

private enum SettingsKey {
    static let appLanguage = "appLanguage"
    static let defaultSkipAlreadyOpen = "defaultSkipAlreadyOpen"
    static let defaultRestoreDelaySeconds = "defaultRestoreDelaySeconds"
    static let defaultIgnoreBounds = "defaultIgnoreBounds"
    static let defaultWindowPlacement = "defaultWindowPlacement"
    static let defaultActiveOnlyFullRestore = "defaultActiveOnlyFullRestore"
}
