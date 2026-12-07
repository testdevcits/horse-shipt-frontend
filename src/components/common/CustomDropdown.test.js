import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import CustomDropdown from './CustomDropdown';
const dropdown = (onChange = jest.fn()) => render(
  <CustomDropdown value="all" onChange={onChange} aria-label="Shipments">
    <option value="all">All Shipments</option><option value="draft">Draft</option>
  </CustomDropdown>
);
test('closes on page scroll and resize but allows scrolling inside its list', () => {
  dropdown();
  fireEvent.click(screen.getByRole('combobox'));
  fireEvent.scroll(screen.getByRole('listbox'));
  expect(screen.queryByRole('listbox')).not.toBeNull();
  fireEvent.scroll(window);
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.click(screen.getByRole('combobox'));
  fireEvent.resize(window);
  expect(screen.queryByRole('listbox')).toBeNull();
});
test('selects an option and closes without reopening from event bubbling', () => {
  const onChange = jest.fn(); dropdown(onChange);
  fireEvent.click(screen.getByRole('combobox'));
  fireEvent.click(screen.getByRole('option', { name: 'Draft' }));
  expect(onChange).toHaveBeenCalledWith({ target: { name: undefined, value: 'draft' } });
  expect(screen.queryByRole('listbox')).toBeNull();
});
test('multiple dropdowns have distinct listbox IDs', () => {
  dropdown(); dropdown();
  const controls = screen.getAllByRole('combobox').map(el => el.getAttribute('aria-controls'));
  expect(new Set(controls).size).toBe(2);
});
