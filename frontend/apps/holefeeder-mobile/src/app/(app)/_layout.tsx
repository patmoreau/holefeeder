import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';
import { BudgetWarnings } from '@/category-budgets/presentation/BudgetWarnings';
import { HomeScreenWidgets } from '@/dashboard/presentation/HomeScreenWidgets';
import { E2ePaymentLink } from '@/flows/events/payment-captured/E2ePaymentLink';
import { PaymentCapturedListener } from '@/flows/events/payment-captured/PaymentCapturedListener';
import { BillsDueBadgeScheduler } from '@/flows/presentation/bills-due-badge/BillsDueBadgeScheduler';
import { tk } from '@/i18n/translations';
import { E2eConfig } from '@/shared/auth/core/e2e-config';
import { useTheme } from '@/shared/theme/core/use-theme';

export const unstable_settings = {
  anchor: '(tabs)',
};

const AppLayout = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();

  return (
    <>
      <BillsDueBadgeScheduler />
      <BudgetWarnings />
      <PaymentCapturedListener />
      {E2eConfig.isEnabled() && <E2ePaymentLink />}
      {Platform.OS === 'ios' && <HomeScreenWidgets />}
      <Stack>
        <Stack.Screen
          name="(tabs)"
          options={{
            headerTitle: '',
            headerTransparent: true,
          }}
        />
        <Stack.Screen
          name="Purchase"
          options={{
            title: t(tk.purchase.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="EditAccount"
          options={{
            title: t(tk.accountEdit.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="AddAccount"
          options={{
            title: t(tk.accountEdit.addTitle),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="EditCategory"
          options={{
            title: t(tk.categoryEdit.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="AddCategory"
          options={{
            title: t(tk.categoryEdit.addTitle),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="BudgetSettings"
          options={{
            presentation: 'modal',
            title: t(tk.budgetSection.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="ManageCategories"
          options={{
            presentation: 'modal',
            title: t(tk.manageCategories.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="ManageCashflows"
          options={{
            presentation: 'modal',
            title: t(tk.manageCashflows.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="EditCashflow"
          options={{
            title: t(tk.cashflowEdit.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="ManageTags"
          options={{
            presentation: 'modal',
            title: t(tk.manageTags.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="SyncSettings"
          options={{
            presentation: 'modal',
            title: t(tk.settings.syncSection.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="ApplePaySetup"
          options={{
            presentation: 'modal',
            title: t(tk.applePaySetup.title),
            headerTransparent: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="PayUpcoming"
          options={{
            presentation: 'modal',
            title: t(tk.payUpcoming.title),
            headerShown: true,
            headerTintColor: theme.colors.tint,
          }}
        />
        <Stack.Screen
          name="accounts/[id]"
          options={{
            presentation: 'transparentModal',
            title: '',
            headerTransparent: true,
          }}
        />
        <Stack.Screen
          name="insights/income"
          options={{
            title: '',
            headerTransparent: true,
          }}
        />
        <Stack.Screen
          name="insights/spending"
          options={{
            title: '',
            headerTransparent: true,
          }}
        />
        <Stack.Screen
          name="flows/[id]"
          options={{
            presentation: 'modal',
            title: '',
            headerTransparent: true,
          }}
        />
      </Stack>
    </>
  );
};

export default AppLayout;
