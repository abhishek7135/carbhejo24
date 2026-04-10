// @ts-nocheck
import { render, screen } from '@testing-library/react';

import { MetricCard, StatusPill } from '../src/components/ui/primitives';

describe('ui primitives', () => {
  it('renders metric cards with detail text', () => {
    render(<MetricCard label="Broker fees" value="$84K" detail="30-day realized" />);
    expect(screen.getByText('Broker fees')).toBeInTheDocument();
    expect(screen.getByText('$84K')).toBeInTheDocument();
    expect(screen.getByText('30-day realized')).toBeInTheDocument();
  });

  it('formats status pills for workflow states', () => {
    render(<StatusPill value="pending_review" />);
    expect(screen.getByText('pending review')).toBeInTheDocument();
  });
});

