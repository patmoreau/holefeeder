import type { ReactNode } from 'react';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';
import { AppNative } from '@/shared/presentation/components/native/AppNative';
import { AppReact } from '@/shared/presentation/components/native/AppReact';
import { AppRectangle } from '@/shared/presentation/components/native/AppRectangle';
import { AppZStack } from '@/shared/presentation/components/native/AppZStack';
import { spacing } from '@/types/theme/design-tokens';
import { smallCardInsets, TOOLBAR_ROW_HEIGHT } from './collapsing-header-heights';
import type { CollapsingHeader } from './use-collapsing-header';

const styles = {
  host: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  refreshing: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  smallCard: {
    minHeight: TOOLBAR_ROW_HEIGHT,
    justifyContent: 'center' as const,
  },
};

export type AppCollapsingHeaderProps = {
  header: CollapsingHeader;
  /** Shown at rest; slides up and fades out as the list scrolls. */
  children: ReactNode;
  /** Takes its place on the toolbar row once collapsed. */
  small?: ReactNode;
  /** A toolbar button sits on the leading side, so the small card must clear it too. */
  leadingToolbar?: boolean;
  /** Shows a spinner just below the header, where the list's own refresh spinner would be hidden. */
  refreshing?: boolean;
};

export const AppCollapsingHeader = ({ header, children, small, leadingToolbar = false, refreshing = false }: AppCollapsingHeaderProps) => {
  const { width } = useWindowDimensions();

  return (
    <>
      <AppNative style={[styles.host, { height: header.fullHeight }]} pointerEvents="none" ignoreSafeArea="all">
        <AppZStack alignment="topLeading">
          <AppRectangle modifiers={header.barModifiers} />
          <AppZStack alignment="topLeading" modifiers={header.largeCardModifiers}>
            <AppReact matchContents>
              <View style={{ width, height: header.fullHeight, overflow: 'hidden' }}>
                <View onLayout={header.onCardLayout}>{children}</View>
              </View>
            </AppReact>
          </AppZStack>
          {small ? (
            <AppZStack alignment="topLeading" modifiers={header.smallCardModifiers}>
              <AppReact matchContents>
                <View style={[styles.smallCard, smallCardInsets({ leadingToolbar }), { width }]} onLayout={header.onSmallCardLayout}>
                  {small}
                </View>
              </AppReact>
            </AppZStack>
          ) : null}
        </AppZStack>
      </AppNative>
      {refreshing ? <ActivityIndicator style={[styles.refreshing, { top: header.fullHeight + spacing.md }]} /> : null}
    </>
  );
};
