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
    const dealt = screen.getAllByText(/\(Demoted\)/).length; // the map step lists the 3 hirelings
    expect(dealt).toBe(2);
    const shown = HIRELINGS_DATA.filter((h) =>
      screen.queryByText(new RegExp(`^${h.name}( \\(Demoted\\))?$`)),
    );
    expect(shown).toHaveLength(3);
    const expected = new Set(
      shown.flatMap((h) =>
        h.replacesFaction === 'vagabond_1'
          ? ['vagabond_1', 'vagabond_2']
          : h.replacesFaction
            ? [h.replacesFaction]
            : [],
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: /SELECT FACTIONS/ }));
    const label = screen.getByRole('button', { name: /wizard excluded/ }).textContent ?? '';
    const listed = label.replace('wizard excluded:', '').split(',').filter(Boolean);
    expect(new Set(listed)).toEqual(expected);
  });

  it('forgets landmarks of an earlier stage when they are switched off', () => {
    render(<SetupPage />);
    fireEvent.click(screen.getByLabelText(/Include Landmarks/));
    fireEvent.click(screen.getByRole('button', { name: /SET THE STAGE/ }));
    fireEvent.click(screen.getByRole('button', { name: /BACK/ }));
    fireEvent.click(screen.getByLabelText(/Include Landmarks/));
    fireEvent.click(screen.getByRole('button', { name: /SET THE STAGE/ }));
    fireEvent.click(screen.getByRole('button', { name: /PROCEED TO DRAFT/ }));
    fireEvent.click(screen.getByRole('button', { name: /draft excluded/ }));
    expect(savedSession().landmarks).toEqual([]);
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
