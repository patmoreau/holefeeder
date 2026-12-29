/* eslint-disable @typescript-eslint/no-require-imports */
const React = require('react');
const { View, Text: RNText, Button: RNButton, TextInput } = require('react-native');

export const Host = ({ children, style }: { children: unknown; style?: unknown }) =>
  React.createElement(View, { testID: 'host', style }, children);

export const BottomSheet = ({ children, isOpened }: { children: unknown; isOpened: boolean }) =>
  isOpened ? React.createElement(View, { testID: 'bottom-sheet' }, children) : null;

export const VStack = ({ children }: { children: unknown }) => React.createElement(View, { testID: 'vstack' }, children);

export const HStack = ({ children }: { children: unknown }) =>
  React.createElement(View, { testID: 'hstack', style: { flexDirection: 'row' } }, children);

export const Text = ({ children }: { children: unknown }) =>
  React.createElement(RNText, { testID: typeof children === 'string' ? children : 'text' }, children);

export const useNativeState = <T>(initialValue: T): { value: T; get: () => T; set: (value: T) => void } => {
  const state = {
    value: initialValue,
    get: () => state.value,
    set: (value: T) => {
      state.value = value;
    },
  };
  return state;
};

export const TextField = ({
  children,
  placeholder,
  text,
  onTextChange,
}: {
  children?: unknown;
  placeholder?: unknown;
  text?: { value: unknown };
  onTextChange?: (value: string) => void;
}) => React.createElement(TextInput, { placeholder, value: text?.value, onChangeText: onTextChange }, children);

export const Button = ({
  children,
  variant,
  role,
  onPress,
  label,
  systemImage,
}: {
  children: unknown;
  variant?: string;
  role?: string;
  onPress?: () => void;
  label?: string;
  systemImage?: string;
}) =>
  React.createElement(
    View,
    { testID: 'button', 'data-variant': variant, 'data-role': role },
    React.createElement(RNButton, { title: label ?? (typeof children === 'string' ? children : 'Button'), onPress }),
    systemImage ? React.createElement(View, { testID: `image-${systemImage}`, onPress }) : null,
    React.createElement(View, null, children)
  );

export const Image = ({ systemName, onPress }: { systemName: string; onPress: unknown }) =>
  React.createElement(View, { testID: `image-${systemName}`, onPress });

export const Group = ({ children }: { children: unknown }) => React.createElement(View, { testID: 'group' }, children);

export const ScrollView = ({ children }: { children: unknown }) => React.createElement(View, { testID: 'scroll-view' }, children);

export const Picker = ({ children }: { children: unknown }) => React.createElement(View, { testID: 'picker' }, children);

export const DatePicker = ({ testID }: { testID?: string }) => React.createElement(View, { testID: testID ?? 'date-picker' });

export const ZStack = ({ children }: { children: unknown }) => React.createElement(View, { testID: 'zstack' }, children);

export const RNHostView = ({ children }: { children: unknown }) => React.createElement(View, { testID: 'rn-host' }, children);

export const SwipeActions = Object.assign(
  ({ children }: { children: unknown }) => React.createElement(View, { testID: 'swipe-actions' }, children),
  {
    Actions: ({ children }: { children: unknown }) => React.createElement(View, { testID: 'swipe-actions-group' }, children),
  }
);

export const Section = ({ children }: { children: unknown }) => React.createElement(View, { testID: 'section' }, children);

export const ListForEach = <T>({ data, children }: { data: T[]; children: (info: { item: T; index: number }) => unknown }) =>
  React.createElement(
    React.Fragment,
    null,
    data.map((item, index) => React.createElement(React.Fragment, { key: index }, children({ item: item, index: index })))
  );

export const Spacer = () => React.createElement(View, { testID: 'spacer' });
