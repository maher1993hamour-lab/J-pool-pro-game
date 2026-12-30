import {createContext, useContext} from 'react';
import type {ReactNode} from 'react';

const GameExitContext = createContext<(() => void) | null>(null);

interface GameExitProviderProps {
  onExitToGames: () => void;
  children: ReactNode;
}

export function GameExitProvider({onExitToGames, children}: GameExitProviderProps) {
  return (
    <GameExitContext.Provider value={onExitToGames}>
      {children}
    </GameExitContext.Provider>
  );
}

export function useGameExit(): (() => void) | null {
  return useContext(GameExitContext);
}
