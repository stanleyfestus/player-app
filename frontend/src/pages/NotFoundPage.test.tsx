import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChakraProvider } from '@chakra-ui/react';
import { describe, it, expect } from 'vitest';
import NotFoundPage from './NotFoundPage';
import theme from '../theme';

describe('NotFoundPage', () => {
  it('explains the page is missing and links back home', () => {
    render(
      <ChakraProvider theme={theme}>
        <MemoryRouter>
          <NotFoundPage />
        </MemoryRouter>
      </ChakraProvider>,
    );

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/');
  });
});
