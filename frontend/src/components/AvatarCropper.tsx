import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  Box,
  Button,
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Slider,
  SliderFilledTrack,
  SliderThumb,
  SliderTrack,
  Spinner,
  Text,
} from '@chakra-ui/react';
import {
  MAX_ZOOM,
  clampView,
  cropRectFor,
  cropToDataUrl,
  initialView,
  loadImageFromFile,
  zoomView,
  type CropView,
  type LoadedImage,
} from '../lib/avatar';
import { translateError, useT } from '../i18n';

// How big the square frame is: as large as the screen allows, up to 440 px,
// and never so tall that the buttons below it fall off a short phone screen.
function frameSize(): number {
  const room = Math.min(window.innerWidth - 80, window.innerHeight - 330);
  return Math.round(Math.max(200, Math.min(440, room)));
}

// The "move and zoom your photo" window. The player drags the photo until the
// face is inside the round guide, zooms with the slider (or the mouse wheel,
// or the arrow and +/- keys), and presses "Use photo". Only then is the
// chosen part cut out (see lib/avatar.ts) and handed to `onDone` as a small
// square data URL.
export default function AvatarCropper({
  file,
  onCancel,
  onDone,
  onError,
}: {
  file: File | null; // the picked photo; the window is open while this is set
  onCancel: () => void;
  onDone: (dataUrl: string) => void;
  onError: (err: unknown) => void; // the photo could not be opened
}) {
  const { t } = useT();
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [frame, setFrame] = useState(frameSize);
  const [view, setView] = useState<CropView>({ zoom: 1, x: 0, y: 0 });
  const [saveError, setSaveError] = useState('');
  const drag = useRef<{ px: number; py: number; vx: number; vy: number } | null>(null);

  // Open the picked file whenever a new one arrives.
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    let loaded: LoadedImage | null = null;
    const size = frameSize();
    setImage(null);
    setSaveError('');
    setFrame(size);
    loadImageFromFile(file)
      .then((img) => {
        if (cancelled) {
          img.release();
          return;
        }
        loaded = img;
        setView(initialView(img.width, img.height, size));
        setImage(img);
      })
      .catch((err) => {
        if (!cancelled) onError(err);
      });
    return () => {
      cancelled = true;
      loaded?.release();
    };
    // onError is deliberately left out: a new function each render must not
    // reload the photo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const move = (dx: number, dy: number, from: CropView) => {
    if (!image) return;
    setView(clampView(image.width, image.height, frame, { ...from, x: from.x + dx, y: from.y + dy }));
  };

  const zoomTo = (zoom: number) => {
    if (!image) return;
    setView((v) => zoomView(image.width, image.height, frame, v, zoom));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, vx: view.x, vy: view.y };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !image) return;
    setView((v) =>
      clampView(image.width, image.height, frame, {
        ...v,
        x: d.vx + (e.clientX - d.px),
        y: d.vy + (e.clientY - d.py),
      }),
    );
  };
  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = 12;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => move(step, 0, view), // photo follows the arrow: left shows more of the right
      ArrowRight: () => move(-step, 0, view),
      ArrowUp: () => move(0, step, view),
      ArrowDown: () => move(0, -step, view),
      '+': () => zoomTo(view.zoom + 0.15),
      '=': () => zoomTo(view.zoom + 0.15),
      '-': () => zoomTo(view.zoom - 0.15),
    };
    const action = keys[e.key];
    if (action) {
      e.preventDefault();
      action();
    }
  };

  const confirm = () => {
    if (!image) return;
    try {
      const rect = cropRectFor(image.width, image.height, frame, view);
      onDone(cropToDataUrl(image, rect));
    } catch (err) {
      setSaveError(translateError(err, t));
    }
  };

  const scale = image ? (frame / Math.min(image.width, image.height)) * view.zoom : 1;

  return (
    <Modal isOpen={!!file} onClose={onCancel} isCentered size="lg" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{t('avatar.cropTitle')}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Text fontSize="sm" color="fg.muted" mb={4}>
            {t('avatar.cropHelp')}
          </Text>

          <Box display="flex" justifyContent="center">
            <Box
              position="relative"
              w={`${frame}px`}
              h={`${frame}px`}
              overflow="hidden"
              borderRadius="md"
              bg="blackAlpha.800"
              cursor="grab"
              _active={{ cursor: 'grabbing' }}
              // Without this the browser would scroll the page while the
              // finger drags the photo.
              style={{ touchAction: 'none' }}
              tabIndex={0}
              role="group"
              aria-label={t('avatar.cropHelp')}
              data-testid="crop-frame"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onWheel={(e) => zoomTo(view.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
              onKeyDown={onKeyDown}
            >
              {image ? (
                <img
                  src={image.element.src}
                  alt=""
                  draggable={false}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: image.width * scale,
                    height: image.height * scale,
                    maxWidth: 'none', // the page's reset would otherwise squash it
                    transform: `translate(${view.x}px, ${view.y}px)`,
                    userSelect: 'none',
                    pointerEvents: 'none',
                  }}
                />
              ) : (
                <Box position="absolute" inset={0} display="flex" alignItems="center" justifyContent="center">
                  <Spinner color="white" />
                </Box>
              )}
              {/* The round guide: avatars are shown as circles, so the corners
                  outside the circle are dimmed. */}
              <Box
                position="absolute"
                inset={0}
                borderRadius="full"
                border="2px solid"
                borderColor="whiteAlpha.900"
                boxShadow="0 0 0 9999px rgba(0,0,0,0.55)"
                pointerEvents="none"
              />
            </Box>
          </Box>

          <HStack mt={5} spacing={3}>
            <Button
              size="sm"
              variant="outline"
              aria-label={t('avatar.zoomOut')}
              onClick={() => zoomTo(view.zoom - 0.25)}
              isDisabled={!image}
            >
              −
            </Button>
            <Slider
              aria-label={t('avatar.zoom')}
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={view.zoom}
              onChange={zoomTo}
              isDisabled={!image}
              focusThumbOnChange={false}
            >
              <SliderTrack>
                <SliderFilledTrack />
              </SliderTrack>
              <SliderThumb />
            </Slider>
            <Button
              size="sm"
              variant="outline"
              aria-label={t('avatar.zoomIn')}
              onClick={() => zoomTo(view.zoom + 0.25)}
              isDisabled={!image}
            >
              +
            </Button>
          </HStack>

          {saveError && (
            <Text role="alert" color="red.500" fontSize="sm" mt={3}>
              {saveError}
            </Text>
          )}
        </ModalBody>
        <ModalFooter gap={3}>
          <Button variant="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button onClick={confirm} isDisabled={!image}>
            {t('avatar.use')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
