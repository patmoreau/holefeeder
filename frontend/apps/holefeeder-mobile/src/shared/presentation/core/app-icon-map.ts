import Add from '@expo/material-symbols/add.xml';
import AddCircle from '@expo/material-symbols/add_circle.xml';
import Analytics from '@expo/material-symbols/analytics.xml';
import Archive from '@expo/material-symbols/archive.xml';
import ArrowDropDown from '@expo/material-symbols/arrow_drop_down.xml';
import CalendarToday from '@expo/material-symbols/calendar_today.xml';
import Cancel from '@expo/material-symbols/cancel.xml';
import Check from '@expo/material-symbols/check.xml';
import ChevronLeft from '@expo/material-symbols/chevron_left.xml';
import ChevronRight from '@expo/material-symbols/chevron_right.xml';
import Circle from '@expo/material-symbols/circle.xml';
import Close from '@expo/material-symbols/close.xml';
import CreditCard from '@expo/material-symbols/credit_card.xml';
import Dashboard from '@expo/material-symbols/dashboard.xml';
import Delete from '@expo/material-symbols/delete.xml';
import Download from '@expo/material-symbols/download.xml';
import Edit from '@expo/material-symbols/edit.xml';
import EditNote from '@expo/material-symbols/edit_note.xml';
import Equal from '@expo/material-symbols/equal.xml';
import FileUploadOff from '@expo/material-symbols/file_upload_off.xml';
import GridView from '@expo/material-symbols/grid_view.xml';
import Info from '@expo/material-symbols/info.xml';
import Key from '@expo/material-symbols/key.xml';
import Label from '@expo/material-symbols/label.xml';
import Language from '@expo/material-symbols/language.xml';
import Layers from '@expo/material-symbols/layers.xml';
import LockClock from '@expo/material-symbols/lock_clock.xml';
import MoreVertical from '@expo/material-symbols/more_vert.xml';
import NetworkCheck from '@expo/material-symbols/network_check.xml';
import Notifications from '@expo/material-symbols/notifications.xml';
import Palette from '@expo/material-symbols/palette.xml';
import Payments from '@expo/material-symbols/payments.xml';
import Settings from '@expo/material-symbols/settings.xml';
import ShoppingCart from '@expo/material-symbols/shopping_cart.xml';
import Star from '@expo/material-symbols/star.xml';
import Storefront from '@expo/material-symbols/storefront.xml';
import Sync from '@expo/material-symbols/sync.xml';
import TextFields from '@expo/material-symbols/text_fields.xml';
import TrendingDown from '@expo/material-symbols/trending_down.xml';
import TrendingUp from '@expo/material-symbols/trending_up.xml';
import Upload from '@expo/material-symbols/upload.xml';
import Wallet from '@expo/material-symbols/wallet.xml';
import Warning from '@expo/material-symbols/warning.xml';
import type { SymbolViewProps } from 'expo-symbols';
import { ImageSourcePropType } from 'react-native';

export type UniversalIcon = {
  ios: Extract<SymbolViewProps['name'], string>;
  android: ImageSourcePropType;
};

const universalIconMapping = {
  account: { ios: 'creditcard', android: CreditCard },
  accounts: { ios: 'wallet.bifold.fill', android: Wallet },
  add: { ios: 'plus', android: Add },
  addCircle: { ios: 'plus.circle', android: AddCircle },
  back: { ios: 'chevron.backward', android: ChevronLeft },
  budgetWarnings: { ios: 'bell.badge', android: Notifications },
  billsDueBadge: { ios: 'app.badge', android: Notifications },
  calendar: { ios: 'calendar', android: CalendarToday },
  cancel: { ios: 'xmark.circle', android: Cancel },
  cashflow: { ios: 'chart.line.uptrend.xyaxis', android: TrendingUp },
  category: { ios: 'tray.2', android: Label },
  close: { ios: 'xmark', android: Close },
  color: { ios: 'paintpalette', android: Palette },
  circle: { ios: 'circle.fill', android: Circle },
  combined: { ios: 'square.stack', android: Layers },
  connected: {
    ios: 'rectangle.connected.to.line.below',
    android: NetworkCheck,
  },
  dashboard: { ios: 'rectangle.3.group', android: Dashboard },
  delete: { ios: 'trash', android: Delete },
  description: { ios: 'pencil.and.list.clipboard', android: EditNote },
  dropdown: { ios: 'chevron.up.chevron.down', android: ArrowDropDown },
  edit: { ios: 'square.and.pencil', android: Edit },
  download: { ios: 'square.and.arrow.down', android: Download },
  equal: { ios: 'equal.circle', android: Equal },
  expand: { ios: 'chevron.right', android: ChevronRight },
  expiresAt: { ios: 'arrow.trianglehead.2.clockwise', android: LockClock },
  favorite: { ios: 'star.fill', android: Star },
  frequency: { ios: 'clock.badge.exclamationmark', android: FileUploadOff },
  inactive: { ios: 'archivebox', android: Archive },
  income: { ios: 'banknote', android: Payments },
  insights: { ios: 'chart.bar', android: Analytics },
  language: { ios: 'globe', android: Language },
  purchase: { ios: 'cart', android: ShoppingCart },
  menu: { ios: 'ellipsis', android: MoreVertical },
  name: { ios: 'textformat', android: TextFields },
  uploadOutstanding: {
    ios: 'square.and.arrow.up.trianglebadge.exclamationmark',
    android: FileUploadOff,
  },
  save: { ios: 'checkmark', android: AddCircle },
  selected: { ios: 'checkmark', android: Check },
  settings: { ios: 'gearshape', android: Settings },
  share: { ios: 'square.and.arrow.up', android: Upload },
  storeItem: { ios: 'shippingbox', android: Storefront },
  sync: { ios: 'arrow.trianglehead.2.clockwise', android: Sync },
  tag: { ios: 'tag', android: Label },
  theme: { ios: 'pencil.and.scribble', android: Edit },
  token: { ios: 'key.horizontal', android: Key },
  type: { ios: 'square.grid.2x2', android: GridView },
  trendUp: { ios: 'chart.line.uptrend.xyaxis', android: TrendingUp },
  trendDown: { ios: 'chart.line.downtrend.xyaxis', android: TrendingDown },
  upload: { ios: 'square.and.arrow.up', android: Upload },
  version: { ios: 'info.circle', android: Info },
  warning: { ios: 'exclamationmark.triangle', android: Warning },
} satisfies Record<string, UniversalIcon>;

export type AppIconName = keyof typeof universalIconMapping;

export const AppIconMap = universalIconMapping;
