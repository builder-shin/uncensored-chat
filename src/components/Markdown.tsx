import { memo, useMemo } from 'react';
import { Linking, Text, View, type ImageStyle, type TextStyle } from 'react-native';
import { Renderer, useMarkdown } from 'react-native-marked';
import type { Theme } from '@/theme';

const open = (href: string) => () => {
  if (/^https?:\/\//i.test(href)) Linking.openURL(href).catch(() => {});
};

class SafeRenderer extends Renderer {
  link(children: string | React.ReactNode[], href: string, styles?: TextStyle) {
    return (
      <Text key={this.getKey()} selectable accessibilityRole="link" onPress={open(href)} style={styles}>
        {children}
      </Text>
    );
  }
  image(uri: string, alt?: string, style?: ImageStyle, title?: string) {
    return /^https:\/\//i.test(uri) ? super.image(uri, alt, style, title) : this.text(alt || uri);
  }
  table(...args: Parameters<Renderer['table']>) {
    return (
      <View key={this.getKey()} style={{ marginVertical: 6 }}>
        {super.table(...args)}
      </View>
    );
  }
  linkImage(href: string, imageUrl: string, alt?: string, style?: ImageStyle) {
    return (
      <View key={this.getKey()}>
        {this.image(imageUrl, alt, style)}
        {this.link(alt || href, href, { textDecorationLine: 'underline' })}
      </View>
    );
  }
}

const mono: TextStyle = { fontFamily: 'monospace', fontSize: 14, lineHeight: 20, fontStyle: 'normal' };

export const Markdown = memo(function Markdown({ value, theme }: { value: string; theme: Theme }) {
  // 렌더러가 요소 key를 차례로 매기므로, 매번 새로 만들어야 앞부분이 다시 그려지지 않는다.
  const renderer = useMemo(() => new SafeRenderer(), [value, theme]);
  const styles = useMemo(() => {
    const text = { color: theme.text, fontSize: 17, lineHeight: 27 };
    const heading = (fontSize: number) => ({ color: theme.text, fontSize, lineHeight: fontSize * 1.4, fontWeight: '700' as const, marginTop: 12, marginBottom: 6, paddingBottom: 0, borderBottomWidth: 0 });
    return {
      text, li: text, em: { ...text, fontStyle: 'italic' as const }, strong: { ...text, fontWeight: '700' as const }, strikethrough: { ...text, textDecorationLine: 'line-through' as const },
      link: { ...text, fontStyle: 'normal' as const, textDecorationLine: 'underline' as const },
      paragraph: { paddingVertical: 6 },
      h1: heading(23), h2: heading(20), h3: heading(18), h4: heading(16), h5: heading(16), h6: heading(16),
      code: { backgroundColor: theme.panel, borderRadius: 18, padding: 16, marginVertical: 8, minWidth: '100%' as const },
      codeText: { ...mono, color: theme.text },
      codespan: { ...mono, fontSize: 15, color: theme.text, backgroundColor: theme.panel, fontWeight: '400' as const },
      blockquote: { borderLeftColor: theme.border, borderLeftWidth: 3, paddingLeft: 12, opacity: 0.85 },
      hr: { borderBottomColor: theme.border, borderBottomWidth: 1, marginVertical: 12 },
      table: { borderColor: theme.border, borderWidth: 1, borderRadius: 12 },
      tableCell: { padding: 10 },
    };
  }, [theme]);
  return <View>{useMarkdown(value, { renderer, styles })}</View>;
});
