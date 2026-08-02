import TabAgainCore
import Foundation
import Testing

@Test func decodesValidSessionMetadataWithoutTabModel() throws {
    let json = """
    {
      "schemaVersion": 1,
      "app": "Microsoft Edge",
      "createdAt": "2026-05-01T10:30:00-07:00",
      "macOSVersion": "Version 15.7.5",
      "edgeVersion": "147.x.xxxx.xx",
      "windowCount": 3,
      "tabCount": 42,
      "windows": [
        {
          "tabs": [
            { "url": "https://example.com/", "title": "Example" }
          ]
        }
      ]
    }
    """

    let metadata = try SessionMetadata.decode(from: Data(json.utf8))

    #expect(metadata.schemaVersion == 1)
    #expect(metadata.app == "Microsoft Edge")
    #expect(metadata.createdAt == "2026-05-01T10:30:00-07:00")
    #expect(metadata.windowCount == 3)
    #expect(metadata.tabCount == 42)
    #expect(metadata.displayCreatedAt == "2026-05-01 10:30:00 GMT-7")
}

@Test func missingOrMalformedCreatedAtDisplaysUnknown() {
    let missing = SessionMetadata(createdAt: nil, savedAt: nil)
    let applescriptMissing = SessionMetadata(createdAt: "missing value", savedAt: " ")
    let malformed = SessionMetadata(createdAt: "not-a-date", savedAt: nil)

    #expect(missing.displayCreatedAt == "Unknown")
    #expect(applescriptMissing.displayCreatedAt == "Unknown")
    #expect(malformed.displayCreatedAt == "not-a-date")
}

@Test func formatsRFC3339TimestampsForDisplay() {
    #expect(SessionMetadata.formattedTimestamp("2026-05-01T18:21:25+08:00") == "2026-05-01 18:21:25 GMT+8")
    #expect(SessionMetadata.formattedTimestamp("2026-05-01T10:21:25Z") == "2026-05-01 10:21:25 GMT+0")
    #expect(SessionMetadata.formattedTimestamp("2026-05-01T09:21:25-07:00") == "2026-05-01 09:21:25 GMT-7")
    #expect(SessionMetadata.formattedTimestamp("2026-05-01T18:21:25+05:30") == "2026-05-01 18:21:25 GMT+5:30")
    #expect(SessionMetadata.formattedTimestamp("2026-05-01T18:21:25.123+08:00") == "2026-05-01 18:21:25 GMT+8")
    #expect(SessionMetadata.formattedTimestamp("not-a-date") == "not-a-date")
    #expect(SessionMetadata.formattedTimestamp("missing value") == "Unknown")
    #expect(SessionMetadata.formattedTimestamp(" ") == "Unknown")
}

@Test func compactSessionSummaryIncludesVersionsAndReadablePluralization() {
    let metadata = SessionMetadata(
        createdAt: "2026-05-02T03:09:12+08:00",
        macOSVersion: "15.7.5 (24G624)",
        edgeVersion: "147.0.3912.86",
        windowCount: 1,
        tabCount: 5
    )

    #expect(CompactSessionSummary.make(from: metadata) == "2026-05-02 03:09:12 GMT+8 · 1 window · 5 tabs · Edge 147.0.3912.86 · macOS 15.7.5")
}

@Test func compactSessionSummaryUsesUnknownDateAndOmitsMissingVersions() {
    let metadata = SessionMetadata(
        createdAt: "missing value",
        macOSVersion: " ",
        edgeVersion: nil,
        windowCount: 2,
        tabCount: 1
    )

    #expect(CompactSessionSummary.make(from: metadata) == "Unknown · 2 windows · 1 tab")
}

@Test func appLanguageOffersSystemAndEightSupportedLanguages() {
    #expect(AppLanguage.allCases == [
        .system,
        .english,
        .simplifiedChinese,
        .traditionalChinese,
        .japanese,
        .korean,
        .french,
        .spanish,
        .italian
    ])
}

@Test func followSystemResolvesSupportedPreferredLanguages() {
    #expect(AppLanguage.resolvedSystemLanguage(from: ["zh-Hans-CN"]) == .simplifiedChinese)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["zh-Hant-TW"]) == .traditionalChinese)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["zh-HK"]) == .traditionalChinese)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["ja-JP"]) == .japanese)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["ko-KR"]) == .korean)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["fr-FR"]) == .french)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["es-ES"]) == .spanish)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["it-IT"]) == .italian)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["de-DE", "fr-FR"]) == .french)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["de-DE", "en-US", "fr-FR"]) == .english)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["de_DE", "zh_Hant_TW"]) == .traditionalChinese)
    #expect(AppLanguage.resolvedSystemLanguage(from: ["de-DE"]) == .english)
    #expect(AppLanguage.resolvedSystemLanguage(from: []) == .english)
}

@Test func localizationUsesSelectedLanguageAndFormatsValues() {
    let systemChinese = AppLocalization(
        language: .system,
        preferredLanguages: ["zh-Hans-CN"]
    )
    let french = AppLocalization(language: .french)
    let spanish = AppLocalization(language: .spanish)

    #expect(systemChinese.resolvedLanguage == .simplifiedChinese)
    #expect(systemChinese.text("Settings") == "设置")
    #expect(systemChinese.text("%d selected", 3) == "已选择 3 项")
    #expect(french.text("Settings") == "Réglages")
    #expect(french.text("Refresh") == "Actualiser")
    #expect(spanish.text("Refresh") == "Actualizar")
    #expect(french.languageName(.traditionalChinese) == "繁體中文")
    #expect(french.text("Untranslated diagnostic") == "Untranslated diagnostic")
}

@Test func everySupportedLanguageTranslatesPrimaryInterfaceText() {
    let interfaceText = [
        "Follow System",
        "Choose Language",
        "Language",
        "Save and reopen your Edge reading windows and tabs.",
        "Settings",
        "Save Windows",
        "Open Saved Tabs",
        "Session name",
        "Refresh Edge Windows",
        "Refresh Saved Sessions",
        "Select All",
        "Select None",
        "%d selected",
        "Save Selected Windows",
        "Window",
        "Tabs",
        "Active Tab",
        "No Edge windows loaded. Click",
        "to refresh.",
        "No Edge windows loaded. Click the refresh icon to refresh.",
        "Select All Tabs",
        "Open Selected Tabs",
        "Open All Tabs",
        "Refresh",
        "Session",
        "Delete Session",
        "Move this saved session to Trash?",
        "Cancel",
        "Move to Trash",
        "Active",
        "Title",
        "Delay",
        "Delay between restored tabs",
        "Ready.",
        "Close",
        "Restore Defaults",
        "Skip URLs already open",
        "Window placement",
        "Current screen",
        "Saved window positions",
        "Main display",
        "Storage",
        "Sessions",
        "Logs",
        "Temporary",
        "Clear Temporary Sessions",
        "Privacy & Safety",
        "macOS Permissions",
        "Open Automation Settings",
        "Reveal",
        "Copy Text"
    ]
    let translatedLanguages = AppLanguage.allCases.filter {
        $0 != .system && $0 != .english
    }

    for language in translatedLanguages {
        for text in interfaceText {
            #expect(AppLocalization.hasExplicitTranslation(text, language: language))
        }
    }
}

@Test func everySupportedLanguageHasCompleteTranslationSet() {
    let translatedLanguages = AppLanguage.allCases.filter {
        $0 != .system && $0 != .english
    }

    for language in translatedLanguages {
        #expect(AppLocalization.missingTranslationKeys(for: language).isEmpty)
    }
}

@Test func compactSessionSummaryUsesSelectedLanguage() {
    let metadata = SessionMetadata(
        createdAt: "missing value",
        macOSVersion: "Version 15.7.5 (Build 24G624)",
        edgeVersion: "147.0.3912.86",
        windowCount: 1,
        tabCount: 5
    )
    let localization = AppLocalization(language: .simplifiedChinese)

    #expect(
        CompactSessionSummary.make(from: metadata, localization: localization)
            == "未知 · 1 个窗口 · 5 个标签页 · Edge 147.0.3912.86 · macOS 15.7.5"
    )
}

@Test func displaysLocalizedMacOSVersionsWithoutBuildCode() {
    #expect(CompactSessionSummary.displayMacOSVersion("版本15.7.5（版号24G624）") == "15.7.5")
    #expect(CompactSessionSummary.displayMacOSVersion("Version 15.7.5 (Build 24G624)") == "15.7.5")
    #expect(CompactSessionSummary.displayMacOSVersion("macOS 15.7.5 (24G624)") == "15.7.5")
    #expect(CompactSessionSummary.displayMacOSVersion("15.7.5") == "15.7.5")
}

@Test func malformedMacOSVersionFallsBackWithoutBuildParentheses() {
    #expect(CompactSessionSummary.displayMacOSVersion("macOS Sonoma (24G624)") == "Sonoma")
    #expect(CompactSessionSummary.displayMacOSVersion("Build 24G624") == nil)
}

@Test func compactSessionSummaryDoesNotIncludeFilename() {
    let metadata = SessionMetadata(
        createdAt: "2026-05-02T03:09:12+08:00",
        macOSVersion: "macOS 15.7.5 (24G624)",
        edgeVersion: "147.0.3912.86",
        windowCount: 1,
        tabCount: 1
    )

    let summary = CompactSessionSummary.make(from: metadata)

    #expect(summary.contains(".json") == false)
    #expect(summary.contains("24G624") == false)
    #expect(summary == "2026-05-02 03:09:12 GMT+8 · 1 window · 1 tab · Edge 147.0.3912.86 · macOS 15.7.5")
}

@Test func decodesEdgeWindowListJSON() throws {
    let json = """
    {
      "app": "Microsoft Edge",
      "windowCount": 2,
      "windows": [
        {
          "windowIndex": 1,
          "windowID": "edge-window-101",
          "tabCount": 7,
          "activeTabIndex": 3,
          "activeTabTitle": "Paper",
          "activeTabURL": "https://example.com/paper",
          "bounds": [0, 40, 1200, 900]
        },
        {
          "windowIndex": 2,
          "windowID": "edge-window-202",
          "tabCount": 4,
          "activeTabIndex": 1,
          "activeTabTitle": "Search",
          "activeTabURL": "https://example.com/search"
        }
      ]
    }
    """

    let windowList = try EdgeWindowList.decode(from: Data(json.utf8))

    #expect(windowList.app == "Microsoft Edge")
    #expect(windowList.windowCount == 2)
    #expect(windowList.windows.count == 2)
    #expect(windowList.windows[0].windowIndex == 1)
    #expect(windowList.windows[0].windowID == "edge-window-101")
    #expect(windowList.windows[0].tabCount == 7)
    #expect(windowList.windows[0].activeTabTitle == "Paper")
    #expect(windowList.windows[0].bounds == [0, 40, 1200, 900])
}

@Test func decodesFullSessionWindowsAndTabs() throws {
    let session = try SavedSession.decode(from: Data(fullSessionJSON.utf8))

    #expect(session.schemaVersion == 1)
    #expect(session.windows.count == 2)
    #expect(session.windows[0].index == 1)
    #expect(session.windows[0].activeTabIndex == 2)
    #expect(session.windows[0].tabs.count == 3)
    #expect(session.windows[0].tabs[1].title == "Paper")
    #expect(session.windows[0].tabs[1].url == "https://example.com/paper")
    #expect(session.windows[1].tabs[0].active == true)
    #expect(session.hasSavedTabs)
}

@Test func emptySavedSessionReportsNoSavedTabs() {
    let session = SavedSession(
        windows: [SavedSessionWindow(index: 1, activeTabIndex: 1, tabs: [])]
    )

    #expect(session.hasSavedTabs == false)
    #expect(session.allTabIDs.isEmpty)
}

@Test func decodesMultiWindowSessionAndPreservesWindowDisplaySections() throws {
    let session = try SavedSession.decode(from: Data(multiWindowSessionJSON.utf8))
    let sections = session.windowDisplaySections

    #expect(session.windowCount == 5)
    #expect(session.tabCount == 10)
    #expect(session.windows.count == 5)
    #expect(sections.map(\.displayNumber) == [1, 2, 3, 4, 5])
    #expect(sections.map { $0.window.tabs.count } == [2, 1, 3, 2, 2])
    #expect(sections.map(\.activeTabPosition) == [1, 0, 2, 0, 1])
}

@Test func oneWindowDisplaySectionDoesNotExposeOriginalEdgeWindowIndex() {
    let session = SavedSession(
        windows: [
            SavedSessionWindow(
                index: 4,
                activeTabIndex: 1,
                tabs: [
                    SavedSessionTab(title: "Only Window", url: "https://example.com/only")
                ]
            )
        ]
    )

    #expect(session.windowDisplaySections.map(\.displayNumber) == [1])
    #expect(session.windowDisplaySections[0].window.index == 4)
}

@Test func multiWindowDisplaySectionsUseSavedSessionOrder() {
    let session = SavedSession(
        windows: [
            SavedSessionWindow(index: 9, tabs: [SavedSessionTab(title: "A", url: "https://example.com/a")]),
            SavedSessionWindow(index: 2, tabs: [SavedSessionTab(title: "B", url: "https://example.com/b")]),
            SavedSessionWindow(index: 7, tabs: [SavedSessionTab(title: "C", url: "https://example.com/c")])
        ]
    )

    #expect(session.windowDisplaySections.map(\.displayNumber) == [1, 2, 3])
    #expect(session.windowDisplaySections.map { $0.window.index } == [9, 2, 7])
}

@Test func savedTabIDsRemainUniqueAcrossWindows() {
    let firstWindowFirstTab = SavedTabID(windowPosition: 0, tabPosition: 0)
    let secondWindowFirstTab = SavedTabID(windowPosition: 1, tabPosition: 0)

    #expect(firstWindowFirstTab != secondWindowFirstTab)
    #expect(Set([firstWindowFirstTab, secondWindowFirstTab]).count == 2)
}

@Test func filtersSelectedTabsAndRecomputesMetadata() throws {
    let session = try SavedSession.decode(from: Data(fullSessionJSON.utf8))
    let filtered = try session.filtered(
        selectedTabIDs: [
            SavedTabID(windowPosition: 0, tabPosition: 0),
            SavedTabID(windowPosition: 0, tabPosition: 2),
            SavedTabID(windowPosition: 1, tabPosition: 0)
        ],
        timestamp: "2026-05-02T12:00:00+08:00"
    )

    #expect(filtered.createdAt == "2026-05-02T12:00:00+08:00")
    #expect(filtered.savedAt == "2026-05-02T12:00:00+08:00")
    #expect(filtered.windowCount == 2)
    #expect(filtered.tabCount == 3)
    #expect(filtered.windows[0].tabs.count == 2)
    #expect(filtered.windows[1].tabs.count == 1)
    #expect(filtered.windows[0].tabs.map(\.url) == ["https://example.com/search", "https://example.com/notes"])
    #expect(filtered.windows.map(\.index) == [1, 3])
}

@Test func normalizesActiveTabWhenOriginalActiveTabIsNotSelected() throws {
    let session = try SavedSession.decode(from: Data(fullSessionJSON.utf8))
    let filtered = try session.filtered(
        selectedTabIDs: [
            SavedTabID(windowPosition: 0, tabPosition: 0),
            SavedTabID(windowPosition: 0, tabPosition: 2)
        ],
        timestamp: "2026-05-02T12:00:00+08:00"
    )

    #expect(filtered.windows.count == 1)
    #expect(filtered.windows[0].activeTabIndex == 1)
    #expect(filtered.windows[0].tabs.map(\.active) == [true, false])
}

@Test func emptySelectedTabListThrows() throws {
    let session = try SavedSession.decode(from: Data(fullSessionJSON.utf8))

    #expect(throws: SelectedTabFilterError.emptySelection) {
        try session.filtered(selectedTabIDs: [], timestamp: "2026-05-02T12:00:00+08:00")
    }
}

@Test func writesFilteredSessionToTemporaryDirectory() throws {
    let session = try SavedSession.decode(from: Data(fullSessionJSON.utf8))
    let directory = try makeTemporaryDirectory()
    let outputURL = try TemporarySelectedSessionWriter.write(
        session: session,
        selectedTabIDs: [SavedTabID(windowPosition: 1, tabPosition: 0)],
        to: directory,
        timestamp: "2026-05-02T12:00:00+08:00"
    )
    let decoded = try SavedSession.decode(from: Data(contentsOf: outputURL))

    #expect(outputURL.deletingLastPathComponent() == directory)
    #expect(decoded.windowCount == 1)
    #expect(decoded.tabCount == 1)
    #expect(decoded.windows[0].tabs[0].url == "https://example.com/db")
}

@Test func buildsSelectedWindowSaveArgumentsSafely() {
    let arguments = SaveCommandArguments.build(
        selectedWindowIndices: [3, 1],
        sessionName: " literature review "
    )

    #expect(arguments == ["--windows", "1,3", "literature review"])
}

@Test func buildsSelectedWindowSaveArgumentsWithStableEdgeIDs() {
    let windows = [
        EdgeWindowSummary(
            windowIndex: 3,
            windowID: "edge-window-303",
            tabCount: 2,
            activeTabIndex: 1,
            activeTabTitle: "Third",
            activeTabURL: "https://example.com/third"
        ),
        EdgeWindowSummary(
            windowIndex: 1,
            windowID: "edge-window-101",
            tabCount: 4,
            activeTabIndex: 2,
            activeTabTitle: "First",
            activeTabURL: "https://example.com/first"
        )
    ]

    let arguments = SaveCommandArguments.build(
        selectedWindows: windows,
        sessionName: "stable windows"
    )

    #expect(arguments == [
        "--window-id", "edge-window-101",
        "--window-id", "edge-window-303",
        "stable windows"
    ])
}

@Test func selectedWindowSaveArgumentsFallBackToIndicesWithoutStableIDs() {
    let windows = [
        EdgeWindowSummary(
            windowIndex: 2,
            tabCount: 1,
            activeTabIndex: 1,
            activeTabTitle: "Fallback",
            activeTabURL: "https://example.com/fallback"
        )
    ]

    let arguments = SaveCommandArguments.build(selectedWindows: windows, sessionName: "fallback")

    #expect(arguments == ["--windows", "2", "fallback"])
}

@Test func buildsNameOnlySaveArgumentsWhenNoWindowsProvided() {
    let arguments = SaveCommandArguments.build(
        selectedWindowIndices: [],
        sessionName: "ai papers"
    )

    #expect(arguments == ["ai papers"])
}

@Test func buildsRestoreArgumentsWithActiveOnlyAndDelay() {
    let arguments = RestoreCommandArguments.build(
        sessionPath: "/tmp/session.json",
        dryRun: true,
        skipAlreadyOpen: true,
        windowPlacement: .mainDisplay,
        activeTabsOnly: true,
        delaySeconds: 3
    )

    #expect(arguments == ["--dry-run", "--dedupe", "--window-placement", "main-display", "--active-only", "--delay", "3", "/tmp/session.json"])
}

@Test func allTabOpenArgumentsAlwaysRestoreEverySavedTab() {
    let arguments = RestoreCommandArguments.buildForAllTabs(
        sessionPath: "/tmp/session.json",
        skipAlreadyOpen: false,
        windowPlacement: .currentScreen,
        delaySeconds: 0
    )

    #expect(arguments == ["--window-placement", "current-screen", "--delay", "0", "/tmp/session.json"])
    #expect(arguments.contains("--active-only") == false)
}

@Test func selectedTabRestoreArgumentsDoNotPassActiveOnly() {
    let arguments = RestoreCommandArguments.buildForSelectedTabs(
        sessionPath: "/tmp/selected-tabs.json",
        dryRun: true,
        skipAlreadyOpen: true,
        windowPlacement: .savedBounds,
        delaySeconds: 1
    )

    #expect(arguments == ["--dry-run", "--dedupe", "--window-placement", "saved-bounds", "--delay", "1", "/tmp/selected-tabs.json"])
    #expect(arguments.contains("--active-only") == false)
}

@Test func restoreDelayArgumentsUseExactDelayValues() {
    for delay in [0, 1, 3, 5] {
        let arguments = RestoreCommandArguments.build(
            sessionPath: "/tmp/session.json",
            skipAlreadyOpen: false,
            activeTabsOnly: false,
            delaySeconds: delay
        )

        let delayIndex = arguments.firstIndex(of: "--delay")
        #expect(delayIndex != nil)
        if let delayIndex, arguments.indices.contains(delayIndex + 1) {
            #expect(arguments[delayIndex + 1] == String(delay))
        }
        #expect(arguments.contains("--active-only") == false)
    }
}

@Test func restoreArgumentsDefaultToCurrentScreenPlacement() {
    let arguments = RestoreCommandArguments.build(
        sessionPath: "/tmp/session.json",
        skipAlreadyOpen: false,
        activeTabsOnly: false,
        delaySeconds: 0
    )

    #expect(arguments == ["--window-placement", "current-screen", "--delay", "0", "/tmp/session.json"])
}

@Test func parsesRestoreOutputUsingActualCounts() {
    let output = """
    Restored 4/10 tabs into 2 new window(s).
    Window placement: current-screen
    Skipped duplicates: 6
    """

    let summary = RestoreOutputSummary.parse(output)

    #expect(summary == RestoreOutputSummary(
        restoredTabs: 4,
        totalTabs: 10,
        restoredWindows: 2,
        skippedDuplicates: 6
    ))
    #expect(summary?.statusMessage(verb: "Opened") == "Opened 4/10 tab(s) in 2 window(s). Skipped 6 duplicate(s).")
}

@Test func scriptRunnerDrainsLargeStandardOutputAndError() async throws {
    let command = """
    /usr/bin/yes stdout | /usr/bin/head -c 1048576
    /usr/bin/yes stderr | /usr/bin/head -c 1048576 >&2
    """
    let result = try await ScriptRunner().run(
        executableURL: URL(fileURLWithPath: "/bin/zsh"),
        arguments: ["-c", command]
    )

    #expect(result.succeeded)
    #expect(result.stdout.utf8.count == 1_048_576)
    #expect(result.stderr.utf8.count == 1_048_576)
}

@Test func scriptRunnerTerminatesCancelledProcess() async throws {
    let start = Date()
    let markerURL = FileManager.default.temporaryDirectory
        .appendingPathComponent("tabagain-cancelled-child-\(UUID().uuidString)")
    let task = Task {
        try await ScriptRunner().run(
            executableURL: URL(fileURLWithPath: "/bin/zsh"),
            arguments: [
                "-c",
                "output=\"$(sleep 1; touch \"$1\")\"",
                "tabagain-cancellation-test",
                markerURL.path
            ]
        )
    }

    try await Task.sleep(for: .milliseconds(100))
    task.cancel()

    do {
        _ = try await task.value
        Issue.record("A cancelled script process should throw CancellationError.")
    } catch is CancellationError {
    } catch {
        Issue.record("Expected CancellationError, received: \(error)")
    }

    #expect(Date().timeIntervalSince(start) < 5)
    try await Task.sleep(for: .milliseconds(1_200))
    #expect(FileManager.default.fileExists(atPath: markerURL.path) == false)
    try? FileManager.default.removeItem(at: markerURL)
}

@Test func parsesValidWindowPlacementValues() {
    #expect(RestoreCommandArguments.WindowPlacement(argumentValue: "current-screen") == .currentScreen)
    #expect(RestoreCommandArguments.WindowPlacement(argumentValue: "saved-bounds") == .savedBounds)
    #expect(RestoreCommandArguments.WindowPlacement(argumentValue: "main-display") == .mainDisplay)
    #expect(RestoreCommandArguments.WindowPlacement(argumentValue: "bogus") == nil)
}

@Test func restoreShellRejectsInvalidWindowPlacementBeforeRestore() throws {
    let result = try runRestoreScriptForValidation(["--window-placement", "bogus", "sessions/missing.json"])

    #expect(result.status != 0)
    #expect(result.output.contains("--window-placement must be one of"))
}

@Test func restoreShellRejectsIgnoreBoundsWithWindowPlacement() throws {
    let result = try runRestoreScriptForValidation(["--ignore-bounds", "--window-placement", "current-screen", "sessions/missing.json"])

    #expect(result.status != 0)
    #expect(result.output.contains("--ignore-bounds cannot be combined with --window-placement"))
}

@Test func malformedJSONProducesFailedSessionItem() throws {
    let directory = try makeTemporaryDirectory()
    let badFile = directory.appendingPathComponent("bad.json")
    try "{ not valid json".write(to: badFile, atomically: true, encoding: .utf8)

    let store = SessionStore(sessionsDirectory: directory)
    let sessions = store.listSessions()

    #expect(sessions.count == 1)
    if sessions.count == 1 {
        guard case .failed = sessions[0].state else {
            Issue.record("Malformed JSON should be reported as a failed session item.")
            return
        }
    }
}

@Test func sessionDeletionValidatorAcceptsJSONFileInsideSessionsDirectory() throws {
    let directory = try makeTemporaryDirectory()
    let sessionFile = directory.appendingPathComponent("session.json")
    try "{}".write(to: sessionFile, atomically: true, encoding: .utf8)

    let validated = try SessionDeletionValidator.validatedSessionFile(
        sessionFile,
        sessionsDirectory: directory
    )

    #expect(validated == sessionFile.standardizedFileURL)
}

@Test func sessionDeletionValidatorRefusesOutsideSessionsDirectory() throws {
    let sessionsDirectory = try makeTemporaryDirectory()
    let outsideDirectory = try makeTemporaryDirectory()
    let outsideFile = outsideDirectory.appendingPathComponent("session.json")
    try "{}".write(to: outsideFile, atomically: true, encoding: .utf8)

    #expect(throws: SessionDeletionValidationError.outsideSessionsDirectory) {
        try SessionDeletionValidator.validatedSessionFile(
            outsideFile,
            sessionsDirectory: sessionsDirectory
        )
    }
}

@Test func sessionDeletionValidatorRefusesNonJSONAndFolders() throws {
    let directory = try makeTemporaryDirectory()
    let textFile = directory.appendingPathComponent("notes.txt")
    let folder = directory.appendingPathComponent("folder.json", isDirectory: true)
    try "not a session".write(to: textFile, atomically: true, encoding: .utf8)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)

    #expect(throws: SessionDeletionValidationError.nonJSONSessionFile) {
        try SessionDeletionValidator.validatedSessionFile(
            textFile,
            sessionsDirectory: directory
        )
    }

    #expect(throws: SessionDeletionValidationError.directoryNotAllowed) {
        try SessionDeletionValidator.validatedSessionFile(
            folder,
            sessionsDirectory: directory
        )
    }
}

@Test func defaultApplicationSupportDirectoryUsesTabAgainName() throws {
    let paths = try AppStoragePaths.defaultPaths()

    #expect(paths.applicationSupportDirectory.lastPathComponent == "TabAgain")
}

@Test func readmeExamplesRemainAccurate() throws {
    let readmeURL = repositoryRoot.appendingPathComponent("README.md")
    let readme = try String(contentsOf: readmeURL, encoding: .utf8)

    #expect(readme.contains(#"./save-edge-session.sh "literature review""#))
    #expect(readme.contains("./save-edge-session.sh --list-windows"))
    #expect(readme.contains("./save-edge-session.sh --windows 1,3"))
    #expect(readme.contains("./restore-edge-session.sh --dry-run"))
    #expect(readme.contains("./restore-edge-session.sh --dedupe"))
    #expect(readme.contains("open TabAgain.xcodeproj"))
    #expect(readme.contains("~/Library/Application Support/TabAgain/sessions/"))
    #expect(readme.contains("Allow your terminal app, or the packaged app if using the GUI version, to control Microsoft Edge."))
}

private let fullSessionJSON = """
{
  "format": "edge-reading-session/v1",
  "schemaVersion": 1,
  "app": "Microsoft Edge",
  "browser": "Microsoft Edge",
  "createdAt": "2026-05-01T10:30:00-07:00",
  "savedAt": "2026-05-01T10:30:00-07:00",
  "macOSVersion": "Version 15.7.5",
  "edgeVersion": "147.x.xxxx.xx",
  "windowCount": 2,
  "tabCount": 4,
  "windows": [
    {
      "index": 1,
      "title": "Research",
      "activeTabIndex": 2,
      "bounds": [0, 40, 1200, 900],
      "tabs": [
        { "index": 1, "title": "Search", "url": "https://example.com/search", "active": false },
        { "index": 2, "title": "Paper", "url": "https://example.com/paper", "active": true },
        { "index": 3, "title": "Notes", "url": "https://example.com/notes", "active": false }
      ]
    },
    {
      "index": 3,
      "title": "Library",
      "activeTabIndex": 1,
      "tabs": [
        { "index": 1, "title": "Database", "url": "https://example.com/db", "active": true }
      ]
    }
  ]
}
"""

private let multiWindowSessionJSON = """
{
  "format": "edge-reading-session/v1",
  "schemaVersion": 1,
  "app": "Microsoft Edge",
  "browser": "Microsoft Edge",
  "createdAt": "2026-05-02T04:07:31+08:00",
  "savedAt": "2026-05-02T04:07:31+08:00",
  "windowCount": 5,
  "tabCount": 10,
  "windows": [
    {
      "index": 1,
      "activeTabIndex": 2,
      "tabs": [
        { "index": 1, "title": "W1 A", "url": "https://example.com/w1/a", "active": false },
        { "index": 2, "title": "W1 B", "url": "https://example.com/w1/b", "active": true }
      ]
    },
    {
      "index": 2,
      "activeTabIndex": 1,
      "tabs": [
        { "index": 1, "title": "W2 A", "url": "https://example.com/w2/a", "active": true }
      ]
    },
    {
      "index": 3,
      "activeTabIndex": 3,
      "tabs": [
        { "index": 1, "title": "W3 A", "url": "https://example.com/w3/a", "active": false },
        { "index": 2, "title": "W3 B", "url": "https://example.com/w3/b", "active": false },
        { "index": 3, "title": "W3 C", "url": "https://example.com/w3/c", "active": true }
      ]
    },
    {
      "index": 4,
      "activeTabIndex": 1,
      "tabs": [
        { "index": 1, "title": "W4 A", "url": "https://example.com/w4/a", "active": true },
        { "index": 2, "title": "W4 B", "url": "https://example.com/w4/b", "active": false }
      ]
    },
    {
      "index": 5,
      "activeTabIndex": 2,
      "tabs": [
        { "index": 1, "title": "W5 A", "url": "https://example.com/w5/a", "active": false },
        { "index": 2, "title": "W5 B", "url": "https://example.com/w5/b", "active": true }
      ]
    }
  ]
}
"""

private func makeTemporaryDirectory() throws -> URL {
    let url = URL(fileURLWithPath: NSTemporaryDirectory(), isDirectory: true)
        .appendingPathComponent(UUID().uuidString, isDirectory: true)
    try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    return url
}

private func runRestoreScriptForValidation(_ arguments: [String]) throws -> (status: Int32, output: String) {
    let process = Process()
    let pipe = Pipe()
    process.executableURL = URL(fileURLWithPath: "/bin/zsh")
    process.arguments = ["restore-edge-session.sh"] + arguments
    process.currentDirectoryURL = repositoryRoot
    process.standardOutput = pipe
    process.standardError = pipe

    try process.run()
    process.waitUntilExit()

    let data = pipe.fileHandleForReading.readDataToEndOfFile()
    return (process.terminationStatus, String(data: data, encoding: .utf8) ?? "")
}

private let repositoryRoot: URL = {
    var url = URL(fileURLWithPath: #filePath, isDirectory: false)
    for _ in 0..<2 {
        url.deleteLastPathComponent()
    }
    return url
}()
