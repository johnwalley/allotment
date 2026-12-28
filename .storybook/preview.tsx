import type { Preview } from "@storybook/react-webpack5";
import { type ReactNode, useEffect } from "react";

type Theme = "light" | "dark";

const CARD_BACKGROUND_COLORS: Record<Theme, string> = {
  light: "rgb(255, 255, 255)",
  dark: "rgb(30, 30, 30)",
};

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

const ThemeDecorator = ({
  theme,
  children,
}: {
  theme: Theme;
  children: ReactNode;
}) => {
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--card-background-color",
      CARD_BACKGROUND_COLORS[theme],
    );
  }, [theme]);

  return children;
};

const preview: Preview = {
  initialGlobals: { theme: prefersDark ? "dark" : "light" },
  globalTypes: {
    theme: {
      description: "Theme for the stories",
      toolbar: {
        title: "Theme",
        items: [
          { value: "light", icon: "sun", title: "Light" },
          { value: "dark", icon: "moon", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, { globals }) => (
      <ThemeDecorator theme={globals.theme}>
        <Story />
      </ThemeDecorator>
    ),
  ],
  parameters: {
    actions: { argTypesRegex: "^on[A-Z].*" },
    backgrounds: { disable: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
  },
};

export default preview;
