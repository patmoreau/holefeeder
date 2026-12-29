import AppIntents
internal import ExpoAppIntents

struct LogPaymentIntent: AppIntent {
  static let title: LocalizedStringResource = "Log Payment"
  static let description = IntentDescription("Keeps a payment in Holefeeder until you approve it.")
  static let openAppWhenRun = false

  @Parameter(title: "Amount")
  var amount: String

  @Parameter(title: "Merchant")
  var merchant: String

  @Parameter(title: "Card")
  var card: String

  static var parameterSummary: some ParameterSummary {
    Summary("Log \(\.$amount) at \(\.$merchant) with \(\.$card)")
  }

  @MainActor
  func perform() async throws -> some IntentResult {
    _ = await AppIntentDispatcher.shared.dispatch(
      name: "logPayment",
      params: [
        "amount": .string(amount),
        "merchant": .string(merchant),
        "card": .string(card),
      ]
    )
    return .result()
  }
}
