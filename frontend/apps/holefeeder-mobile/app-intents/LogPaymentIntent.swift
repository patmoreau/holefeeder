import AppIntents
internal import ExpoAppIntents
import UserNotifications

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

  @Parameter(title: "Notify", default: true)
  var notify: Bool

  static var parameterSummary: some ParameterSummary {
    Summary("Log \(\.$amount) at \(\.$merchant) with \(\.$card)") {
      \.$notify
    }
  }

  @MainActor
  func perform() async throws -> some IntentResult {
    let id = await AppIntentDispatcher.shared.dispatch(
      name: "logPayment",
      params: [
        "amount": .string(amount),
        "merchant": .string(merchant),
        "card": .string(card),
      ]
    )
    if notify {
      await postNotification(id: id)
    }
    return .result()
  }

  private func postNotification(id: String) async {
    let content = UNMutableNotificationContent()
    content.title = merchant
    content.body = amount
    content.sound = .default
    let request = UNNotificationRequest(identifier: "pending-payment-\(id)", content: content, trigger: nil)
    try? await UNUserNotificationCenter.current().add(request)
  }
}
