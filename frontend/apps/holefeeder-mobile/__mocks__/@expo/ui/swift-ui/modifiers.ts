export const frame = jest.fn((props) => props);
export const padding = jest.fn((props) => props);
export const border = jest.fn((props) => props);
export const font = jest.fn((props) => props);
export const fixedSize = jest.fn((props) => props);
export const ignoreSafeArea = jest.fn((props) => props);
export const buttonStyle = jest.fn((props) => props);
export const labelStyle = jest.fn((props) => props);
export const tint = jest.fn((props) => props);
export const foregroundStyle = jest.fn((props) => props);
export const controlSize = jest.fn((props) => props);
export const autocorrectionDisabled = jest.fn((props) => props);
export const background = jest.fn((props) => props);
export const clipShape = jest.fn((props) => props);
export const pickerStyle = jest.fn((props) => props);
export const tag = jest.fn((props) => props);
export const disabled = jest.fn((props) => props);
export const presentationDetents = jest.fn((props) => props);
export const presentationDragIndicator = jest.fn((props) => props);
export const refreshable = jest.fn((props) => props);
export const submitLabel = jest.fn((props) => props);
export const keyboardType = jest.fn((props) => props);
export const lineLimit = jest.fn((props) => props);
export const lineSpacing = jest.fn((props) => props);
export const minimumScaleFactor = jest.fn((props) => props);
export const multilineTextAlignment = jest.fn((props) => props);
export const accessibilityElement = jest.fn((props) => props);
export const accessibilityAddTraits = jest.fn((props) => props);
export const onGeometryChange = jest.fn((props) => props);
export const onSubmit = jest.fn((props) => props);
export const textContentType = jest.fn((props) => props);
export const textInputAutocapitalization = jest.fn((props) => props);
export const kerning = jest.fn((props) => props);
export const listRowBackground = jest.fn((props) => props);
export const listRowInsets = jest.fn((props) => props);
export const listRowSeparator = jest.fn((props) => props);
export const onTapGesture = jest.fn((props) => props);
export const contentShape = jest.fn((props) => props);
export const shapes = {
  rectangle: jest.fn(() => ({ type: 'rectangle' })),
  roundedRectangle: jest.fn((props) => ({ type: 'roundedRectangle', ...props })),
  capsule: jest.fn(() => ({ type: 'capsule' })),
  circle: jest.fn(() => ({ type: 'circle' })),
  ellipse: jest.fn(() => ({ type: 'ellipse' })),
};
export const cornerRadius = jest.fn((props) => props);
export const onAppear = jest.fn((props) => props);
export const createModifier = jest.fn((name, params) => ({ $type: name, ...params }));
export const createModifierWithEventListener = jest.fn((name, eventListener) => ({ $type: name, eventListener }));
export const scrollDismissesKeyboard = jest.fn((props) => props);
export const onScrollPhaseChange = jest.fn((callback) => callback);
