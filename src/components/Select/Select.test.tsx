import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Bravo' },
];

describe('Select', () => {
  it('is labelled and renders every option', () => {
    render(<Select label="Sort by" value="a" onChange={() => {}} options={options} />);
    const select = screen.getByRole('combobox', { name: 'Sort by' });
    expect(select).toHaveValue('a');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Alpha', 'Bravo']);
  });

  it('reports the selected value', async () => {
    // Controlled select: React resets the DOM value after the event, so read it inside the handler.
    const onChange = vi.fn((e: React.ChangeEvent<HTMLSelectElement>) => e.target.value);
    render(<Select label="Sort by" value="a" onChange={onChange} options={options} />);
    await userEvent.selectOptions(screen.getByRole('combobox'), 'b');
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveLastReturnedWith('b');
  });
});
