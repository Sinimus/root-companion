import React from 'react';
import { render, screen } from '@testing-library/react';
import { TurnGuide } from '@/components/TurnGuide';
import { IFactionGuide } from '@/types/engine';

jest.mock('lucide-react', () => ({
  AlertTriangle: () => <span />,
  Check: () => <span />,
  ChevronRight: () => <span />,
  Book: () => <span />,
  X: () => <span />,
  MapPin: () => <span />,
  Info: () => <span />,
  Lightbulb: () => <span />,
}));

jest.mock('next/link', () => {
  const MockLink = ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

const guide: IFactionGuide = {
  factionId: 'marquise',
  setup: ['Place the keep.'],
  phases: [
    {
      id: 'birdsong',
      title: 'Birdsong',
      color: 'border-orange-500 bg-orange-900',
      steps: [{ id: 'birdsong-step', title: 'Birdsong step' }],
    },
    {
      id: 'daylight',
      title: 'Daylight',
      color: 'border-blue-500 bg-blue-900',
      steps: [{ id: 'daylight-step', title: 'Daylight step' }],
    },
    {
      id: 'evening',
      title: 'Evening',
      color: 'border-purple-500 bg-purple-900',
      steps: [{ id: 'evening-step', title: 'Evening step' }],
    },
  ],
};

describe('TurnGuide saved progress (root_phase_<faction>, root_steps_<faction>)', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('starts on the injected Setup phase when nothing is saved', async () => {
    render(<TurnGuide guide={guide} />);
    // setup is shown before the guide's phases
    expect(await screen.findByRole('heading', { name: 'Setup' })).toBeInTheDocument();
    // 1 Setup + 3 guide phases = 4 phases in total
    expect(screen.getByText('Phase 1/4')).toBeInTheDocument();
  });

  it('restores a valid saved phase index', async () => {
    localStorage.setItem('root_phase_marquise', '2');
    render(<TurnGuide guide={guide} />);
    // saved index 2 is the second guide phase (Daylight), the third phase overall
    expect(await screen.findByRole('heading', { name: 'Daylight' })).toBeInTheDocument();
    // saved index 2 of 0..3 shows phase 3/4
    expect(screen.getByText('Phase 3/4')).toBeInTheDocument();
  });

  it('restores valid saved completed steps', async () => {
    localStorage.setItem('root_steps_marquise', JSON.stringify(['setup-0']));
    render(<TurnGuide guide={guide} />);
    expect(await screen.findByRole('heading', { name: 'Setup' })).toBeInTheDocument();
    // the saved completed step is kept in the persisted step list
    expect(localStorage.getItem('root_steps_marquise')).toContain('setup-0');
  });

  test.failing(
    'RULE CONFLICT: a saved phase index that is not a number does not crash the TurnGuide (saved state)',
    () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      localStorage.setItem('root_phase_marquise', 'not-a-number');
      // saved state must be validated: an invalid phase index must not crash the guide
      // RULE CONFLICT: code stores NaN and renders allPhases[NaN].color
      expect(() => render(<TurnGuide guide={guide} />)).not.toThrow();
      expect(screen.getByRole('heading', { name: 'Setup' })).toBeInTheDocument();
    },
  );

  test.failing(
    'RULE CONFLICT: a saved phase index past the last phase does not crash the TurnGuide (saved state)',
    () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      localStorage.setItem('root_phase_marquise', '99');
      // saved state must be validated: an out-of-range phase index must not crash the guide
      // RULE CONFLICT: code renders allPhases[99].color (undefined)
      expect(() => render(<TurnGuide guide={guide} />)).not.toThrow();
    },
  );

  test.failing(
    'RULE CONFLICT: damaged saved steps JSON does not crash the TurnGuide (saved state)',
    () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      localStorage.setItem('root_steps_marquise', '[not-json');
      // saved state must be validated: malformed steps JSON must not crash the guide
      // RULE CONFLICT: code calls JSON.parse without a try/catch in the effect
      expect(() => render(<TurnGuide guide={guide} />)).not.toThrow();
    },
  );

  test.failing(
    'RULE CONFLICT: a saved steps value that is JSON but not a list does not crash the TurnGuide (saved state)',
    () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      localStorage.setItem('root_steps_marquise', JSON.stringify({ step: true }));
      // saved state must be validated: a non-list steps value must not crash the guide
      // RULE CONFLICT: new Set(object) throws because a plain object is not iterable
      expect(() => render(<TurnGuide guide={guide} />)).not.toThrow();
    },
  );
});
