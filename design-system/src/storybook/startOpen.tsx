import { createContext, useContext } from 'react';
import type { Decorator } from '@storybook/react-vite';

/**
 * Whether an overlay demo (Modal, Drawer) should start open: yes on the story's own canvas, so
 * it shows straight away; no on the Docs page, which renders every story at once and would
 * otherwise stack every dialog on top of each other. There, each opens from its button.
 */
const StartOpenContext = createContext(true);

export const startOpenDecorator: Decorator = (Story, context) => (
  <StartOpenContext.Provider value={context.viewMode !== 'docs'}>
    <Story />
  </StartOpenContext.Provider>
);

export const useStartOpen = () => useContext(StartOpenContext);
