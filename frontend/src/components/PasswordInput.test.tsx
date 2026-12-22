import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChakraProvider, FormControl, FormLabel } from '@chakra-ui/react';
import { describe, it, expect } from 'vitest';
import PasswordInput from './PasswordInput';
import theme from '../theme';

function renderField() {
  render(
    <ChakraProvider theme={theme}>
      <FormControl>
        <FormLabel>Password</FormLabel>
        <PasswordInput />
      </FormControl>
    </ChakraProvider>,
  );
  return screen.getByLabelText(/^password$/i);
}

describe('PasswordInput', () => {
  it('hides what is typed by default', () => {
    expect(renderField()).toHaveAttribute('type', 'password');
  });

  it('shows the password when Show is clicked, and hides it again on Hide', async () => {
    const user = userEvent.setup();
    const input = renderField();
    await user.type(input, 'secret-123');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('secret-123');

    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(input).toHaveAttribute('type', 'password');
  });
});
