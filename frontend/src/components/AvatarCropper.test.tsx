import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChakraProvider } from '@chakra-ui/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AvatarCropper from './AvatarCropper';
import theme from '../theme';
import * as avatarLib from '../lib/avatar';

// jsdom cannot decode or draw images: the "loaded" photo is a fake 800x600 one
// and cutting it out is recorded instead of drawn. The crop maths stays real.
vi.mock('../lib/avatar', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/avatar')>()),
  loadImageFromFile: vi.fn(),
  cropToDataUrl: vi.fn().mockReturnValue('data:image/jpeg;base64,CUT'),
}));

const loadImageFromFile = avatarLib.loadImageFromFile as ReturnType<typeof vi.fn>;
const cropToDataUrl = avatarLib.cropToDataUrl as ReturnType<typeof vi.fn>;

const file = new File(['x'], 'me.jpg', { type: 'image/jpeg' });

function setup(overrides: Partial<React.ComponentProps<typeof AvatarCropper>> = {}) {
  const props = { onCancel: vi.fn(), onDone: vi.fn(), onError: vi.fn(), ...overrides };
  render(
    <ChakraProvider theme={theme}>
      <AvatarCropper file={file} {...props} />
    </ChakraProvider>,
  );
  return props;
}

async function openAndWait() {
  const use = await screen.findByRole('button', { name: /use photo/i });
  await waitFor(() => expect(use).toBeEnabled());
  return use;
}

// The rectangle (in photo pixels) that was cut out the last time.
const lastRect = () => {
  const calls = cropToDataUrl.mock.calls;
  return calls[calls.length - 1][1] as avatarLib.CropRect;
};

describe('AvatarCropper', () => {
  beforeEach(() => {
    cropToDataUrl.mockClear();
    loadImageFromFile.mockReset();
    loadImageFromFile.mockResolvedValue({
      element: { src: 'blob:fake' },
      width: 800,
      height: 600,
      release: () => {},
    });
  });

  it('cuts out the middle of the photo when nothing is moved', async () => {
    const props = setup();
    await userEvent.click(await openAndWait());

    expect(props.onDone).toHaveBeenCalledWith('data:image/jpeg;base64,CUT');
    expect(lastRect().side).toBeCloseTo(600);
    expect(lastRect().sx).toBeCloseTo(100);
    expect(lastRect().sy).toBeCloseTo(0);
  });

  it('moves the cut-out with the arrow keys, but not past the photo edge', async () => {
    setup();
    const use = await openAndWait();
    const frame = screen.getByTestId('crop-frame');

    fireEvent.keyDown(frame, { key: 'ArrowRight' }); // photo moves left
    fireEvent.keyDown(frame, { key: 'ArrowDown' }); // already at the top/bottom: no room
    await userEvent.click(use);

    expect(lastRect().sx).toBeGreaterThan(100);
    expect(lastRect().sy).toBeCloseTo(0);
  });

  it('zooms in towards the middle with the + button', async () => {
    setup();
    const use = await openAndWait();

    await userEvent.click(screen.getByRole('button', { name: /zoom in/i }));
    await userEvent.click(use);

    // zoom 1.25: a smaller square (480 of 600) around the same centre
    expect(lastRect().side).toBeCloseTo(480);
    expect(lastRect().sx).toBeCloseTo(160);
    expect(lastRect().sy).toBeCloseTo(60);
  });

  it('keeps Use photo disabled until the photo has opened', async () => {
    loadImageFromFile.mockReturnValue(new Promise(() => {})); // never finishes
    setup();
    expect(await screen.findByRole('button', { name: /use photo/i })).toBeDisabled();
  });

  it('reports a photo that cannot be opened', async () => {
    const failure = new Error('Could not read that image');
    loadImageFromFile.mockRejectedValue(failure);
    const props = setup();
    await waitFor(() => expect(props.onError).toHaveBeenCalledWith(failure));
    expect(props.onDone).not.toHaveBeenCalled();
  });

  it('closes without choosing anything on Cancel', async () => {
    const props = setup();
    await openAndWait();
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(props.onCancel).toHaveBeenCalled();
    expect(props.onDone).not.toHaveBeenCalled();
  });

  it('is in Dutch when the language is Dutch', async () => {
    const { useLangStore } = await import('../i18n');
    useLangStore.getState().setLang('nl');
    try {
      setup();
      expect(await screen.findByText('Foto bijsnijden')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Foto gebruiken' })).toBeInTheDocument();
    } finally {
      useLangStore.getState().setLang('en');
    }
  });
});
