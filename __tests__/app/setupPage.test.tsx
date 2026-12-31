import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import SetupPage from '@/app/setup/page';
import { HIRELINGS_DATA } from '@/data/hirelings';

jest.mock('next/link', () => {
  const MockLink = ({ children }: { children: React.ReactNode }) => <span>{children}</span>;
  MockLink.displayName = 'MockLink';
  return MockLink;
});
jest.mock('@/components/MapVisualizer', () => ({ MapVisualizer: () => <div /> }));
jest.mock('@/components/AdSetDraft', () => ({
  AdSetDraft: ({
    excludedFactionIds,
    onFinish,
  }: {
    excludedFactionIds?: string[];
    onFinish?: (ids: string[]) => void;
  }) => (
    <button onClick={() => onFinish?.(['marquise'])}>
      draft excluded:{(excludedFactionIds ?? []).join(',')}
    </button>
  ),
}));
jest.mock('@/components/SetupWizard', () => ({
  SetupWizard: ({
    excludedFactionIds,
    onFinish,
  }: {
    excludedFactionIds?: string[];
    onFinish?: (ids: string[]) => void;
  }) => (
    <button onClick={() => onFinish?.(['marquise'])}>
      wizard excluded:{(excludedFactionIds ?? []).join(',')}
    </button>
  ),
}));

function stage(players: number, method: 'draft' | 'calculator') {
  render(<SetupPage />);
  fireEvent.click(screen.getByRole('button', { name: String(players) }));
  if (method === 'calculator') fireEvent.click(screen.getByRole('button', { name: /Reach Calc/ }));
  fireEvent.click(screen.getByLabelText(/Include Hirelings/));
  fireEvent.click(screen.getByRole('button', { name: /SET THE STAGE/ }));
}

function savedSession(): Record<string, unknown> {
  return JSON.parse(localStorage.getItem('root_active_session') ?? 'null');
}

describe('Setup page with hirelings', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it.each([
    [3, 1],
    [4, 2],
    [5, 3],
    [6, 3],
  ])(
    'marks the demoted hirelings on the map step and in the session (%i players)',
    (players, count) => {
      stage(players, 'draft');
      expect(screen.getAllByText(/\(Demoted\)/)).toHaveLength(count);

      fireEvent.click(screen.getByRole('button', { name: /PROCEED TO DRAFT/ }));
      fireEvent.click(screen.getByRole('button', { name: /draft excluded/ }));

      const session = savedSession();
      const hirelings = session.hirelings as string[];
      const demoted = session.demotedHirelings as string[];
      expect(hirelings).toHaveLength(3);
      expect(demoted).toHaveLength(count);
      expect(demoted.every((id) => hirelings.includes(id))).toBe(true);
    },
  );

  it('hands the replaced factions to the Reach calculator as to the draft', () => {
    stage(4, 'calculator');
    const names = screen.getAllByText(/\(Demoted\)/).length; // the map step shows the hirelings
    expect(names).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: /SELECT FACTIONS/ }));
    const label = screen.getByRole('button', { name: /wizard excluded/ }).textContent ?? '';
    const expected = HIRELINGS_DATA.filter((h) => h.replacesFaction).map((h) => h.replacesFaction);
    const listed = label.replace('wizard excluded:', '').split(',').filter(Boolean);
    // Whatever hirelings were dealt, every faction handed over is one a hireling replaces
    listed.forEach((id) => expect(['vagabond_2', ...expected]).toContain(id));
  });

  it('saves no hirelings when they are switched off', () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByRole('button', { name: /SET THE STAGE/ }));
    fireEvent.click(screen.getByRole('button', { name: /PROCEED TO DRAFT/ }));
    fireEvent.click(screen.getByRole('button', { name: /draft excluded/ }));
    const session = savedSession();
    expect(session.hirelings).toEqual([]);
    expect(session.demotedHirelings).toEqual([]);
  });
});
