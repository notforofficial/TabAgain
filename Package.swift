// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "EdgeReadingSession",
    platforms: [
        .macOS(.v14)
    ],
    products: [
        .library(name: "EdgeReadingSessionCore", targets: ["EdgeReadingSessionCore"]),
        .executable(name: "EdgeReadingSession", targets: ["EdgeReadingSession"])
    ],
    targets: [
        .target(name: "EdgeReadingSessionCore"),
        .executableTarget(
            name: "EdgeReadingSession",
            dependencies: ["EdgeReadingSessionCore"]
        ),
        .testTarget(
            name: "EdgeReadingSessionTests",
            dependencies: ["EdgeReadingSessionCore"]
        )
    ]
)
