import ExpoModulesCore
import SwiftUI

public class BudgetBarModule: Module {
    public func definition() -> ModuleDefinition {
        Name("BudgetBar")

        View(BudgetBarSwiftUI.self)
    }
}
