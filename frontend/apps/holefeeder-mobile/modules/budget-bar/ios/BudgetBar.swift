import ExpoModulesCore
import SwiftUI

internal final class BudgetBarProps: ExpoSwiftUI.ViewProps {
    @Field var usedShare: Double = 0
    @Field var elapsedShare: Double = 0
    @Field var color: Color = .green
    @Field var trackColor: Color = .gray
    @Field var markerColor: Color = .primary
}

internal struct BudgetBarSwiftUI: ExpoSwiftUI.View {
    @ObservedObject var props: BudgetBarProps

    private let barHeight: CGFloat = 8
    private let markerSize = CGSize(width: 2, height: 14)

    private func clamped(_ share: Double) -> CGFloat {
        CGFloat(min(max(share, 0), 1))
    }

    var body: some View {
        GeometryReader { geometry in
            ZStack(alignment: .leading) {
                Capsule().fill(props.trackColor).frame(height: barHeight)
                Rectangle()
                    .fill(props.color)
                    .frame(width: geometry.size.width * clamped(props.usedShare), height: barHeight)
                RoundedRectangle(cornerRadius: 1)
                    .fill(props.markerColor)
                    .frame(width: markerSize.width, height: markerSize.height)
                    .offset(x: (geometry.size.width - markerSize.width) * clamped(props.elapsedShare))
            }
            .mask(alignment: .leading) {
                ZStack(alignment: .leading) {
                    Capsule().frame(height: barHeight)
                    Rectangle()
                        .frame(width: markerSize.width, height: markerSize.height)
                        .offset(x: (geometry.size.width - markerSize.width) * clamped(props.elapsedShare))
                }
            }
        }
        .frame(height: markerSize.height)
        .accessibilityHidden(true)
    }
}
