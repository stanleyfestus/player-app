import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChakraProvider } from '@chakra-ui/react';
import { afterEach, describe, it, expect } from 'vitest';
import HomePage from './HomePage';
import theme from '../theme';
import { useLangStore } from '../i18n';

// HomePage needs two providers to render, same as in the real app:
// a Router (its buttons are react-router links) and ChakraProvider with
// our theme (gradients like "brand.500" are resolved from theme tokens —
// without the theme, Chakra can't look them up and throws).
function renderHome() {
  return render(
    <ChakraProvider theme={theme}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </ChakraProvider>,
  );
}

describe('HomePage', () => {
  afterEach(() => useLangStore.getState().setLang('en'));

  it('renders the hero heading', () => {
    renderHome();
    expect(
      screen.getByRole('heading', { name: /football talent gets seen/i }),
    ).toBeInTheDocument();
  });

  it('renders the hero heading in Dutch after switching language', () => {
    useLangStore.getState().setLang('nl');
    renderHome();
    expect(
      screen.getByRole('heading', { name: /waar voetbaltalent wordt gezien/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/registreer als speler/i)).toBeInTheDocument();
  });

  it('shows the partner logos with the section heading', () => {
    renderHome();
    // Each logo appears twice: once in the desktop band, once in the phone list.
    expect(screen.getAllByAltText('EFAA').length).toBeGreaterThan(0);
    expect(screen.getAllByAltText('ProAgent').length).toBeGreaterThan(0);
    expect(screen.getAllByAltText('Voetbaltalent Academy Limburg').length).toBeGreaterThan(0);
    expect(screen.getAllByAltText('Vlieservice').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Who we work with').length).toBeGreaterThan(0);
  });

  it('leaves out a logo whose file is missing, and the heading when none load', () => {
    renderHome();

    // A logo file that does not exist makes the browser fire "error".
    for (const name of ['EFAA', 'ProAgent', 'Vlieservice']) {
      for (const img of screen.getAllByAltText(name)) fireEvent.error(img);
    }
    expect(screen.queryByAltText('EFAA')).not.toBeInTheDocument();
    expect(screen.queryByAltText('ProAgent')).not.toBeInTheDocument();
    expect(screen.queryByAltText('Vlieservice')).not.toBeInTheDocument();
    expect(screen.getAllByAltText('Voetbaltalent Academy Limburg').length).toBeGreaterThan(0);

    for (const img of screen.getAllByAltText('Voetbaltalent Academy Limburg')) fireEvent.error(img);
    expect(screen.queryByText('Who we work with')).not.toBeInTheDocument();
  });
});
