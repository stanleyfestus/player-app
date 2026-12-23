import { useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  Text,
  Button,
  SimpleGrid,
  VStack,
  HStack,
  Flex,
  Image,
  Link,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
} from '@chakra-ui/react';
import { AGENCY_NAME, CONTACT_EMAIL } from '../config/site';
import { useT, type TKey } from '../i18n';

// Contact is a plain mailto: link (opens the visitor's own email app), so
// there is no form, no backend and no visitor data for us to store. The
// address and the agency name live in config/site.ts.

// The big photo behind the hero. Replace the file (or this path) with your
// own best photo; a dark, wide shot with empty space on the left works best.
const HERO_IMAGE = '/images/services/stadium.jpg';

// The page content lives here once and is shown two ways: as full sections
// on desktop, and as tap-to-open rows under the hero on phones.
// Titles and texts are translation keys (see i18n/en.ts and nl.ts); they are
// turned into the visitor's language where they are shown.
const STEPS: Array<{ n: string; title: TKey; body: TKey }> = [
  { n: '01', title: 'home.step1.title', body: 'home.step1.body' },
  { n: '02', title: 'home.step2.title', body: 'home.step2.body' },
  { n: '03', title: 'home.step3.title', body: 'home.step3.body' },
];

const SERVICES: Array<{ image: string; title: TKey; body: TKey }> = [
  { image: '/images/services/full-player-support.avif', title: 'home.service1.title', body: 'home.service1.body' },
  { image: '/images/services/trial-placements.avif', title: 'home.service2.title', body: 'home.service2.body' },
  { image: '/images/services/match-reporting.avif', title: 'home.service3.title', body: 'home.service3.body' },
  { image: '/images/services/contract-support.avif', title: 'home.service4.title', body: 'home.service4.body' },
  { image: '/images/services/career-advice.avif', title: 'home.service5.title', body: 'home.service5.body' },
  { image: '/images/services/pitch-texture.svg', title: 'home.service6.title', body: 'home.service6.body' },
];

// Partner logos. Each file lives in public/images/partners/ under the name
// below. `plate` is the colour of the small tile behind the logo: a white
// logo (like ProAgent's) needs a dark tile, a dark logo needs a light one.
// A logo whose file is missing is simply left out.
const PARTNERS: Array<{ name: string; file: string; plate: 'light' | 'dark' }> = [
  { name: 'EFAA', file: 'efaa_logo-with-descriptor-e1585817250371_png.webp', plate: 'light' },
  { name: 'ProAgent', file: 'ProAgent-wit.png', plate: 'dark' },
  { name: 'Voetbaltalent Academy Limburg', file: 'talent.png', plate: 'light' },
  { name: 'Vlieservice', file: 'vlieservice_logo.png', plate: 'dark' },
];

// Small uppercase monospace label that sits above a heading.
function Eyebrow({ children, color = 'accent' }: { children: ReactNode; color?: string }) {
  return (
    <Text
      fontFamily="mono"
      fontSize="xs"
      fontWeight={500}
      textTransform="uppercase"
      letterSpacing="widest"
      color={color}
      mb={3}
    >
      {children}
    </Text>
  );
}

// Numbered step: mono number, title, one line. Used in "How it works".
function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <Box borderTop="2px solid" borderColor="accent" pt={4}>
      <Text fontFamily="mono" fontSize="sm" color="accent" mb={2}>
        {n}
      </Text>
      <Heading as="h3" size="md" mb={2} textTransform="uppercase">
        {title}
      </Heading>
      <Text color="fg.muted">{body}</Text>
    </Box>
  );
}

// Service card: photo on top, short copy below. Colors come from semantic
// tokens, so the same card works in light and dark mode.
function ServiceCard({
  image,
  title,
  body,
}: {
  image: string;
  title: string;
  body: string;
}) {
  return (
    <Box
      bg="bg.surface"
      border="1px solid"
      borderColor="line"
      borderRadius="lg"
      overflow="hidden"
      transition="transform 0.15s ease, border-color 0.15s ease"
      _hover={{ transform: 'translateY(-4px)', borderColor: 'accent' }}
    >
      <Image src={image} alt="" h="150px" w="100%" objectFit="cover" />
      <Box p={5}>
        <Text
          fontFamily="mono"
          fontSize="xs"
          fontWeight={500}
          textTransform="uppercase"
          letterSpacing="wider"
          color="accent"
          mb={2}
        >
          {title}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {body}
        </Text>
      </Box>
    </Box>
  );
}

// One row of the phone accordion: a mono label that opens its content.
// It is defined out here, not inside HomePage, on purpose: a component
// created inside another component is a "new" component on every render,
// so React would reset the row (close it, drop typing focus) each time the
// contact form state changes.
function MobileRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <AccordionItem borderColor="whiteAlpha.300">
      <AccordionButton px={0} py={3} _hover={{ bg: 'transparent' }}>
        <Text
          flex={1}
          textAlign="left"
          fontFamily="mono"
          fontSize="sm"
          fontWeight={500}
          textTransform="uppercase"
          letterSpacing="wider"
          color="mint.200"
        >
          {title}
        </Text>
        <AccordionIcon color="mint.200" />
      </AccordionButton>
      {/* maxH + overflowY: an opened row scrolls inside itself instead of
          making the whole page scroll. */}
      <AccordionPanel px={0} pb={4} maxH="38svh" overflowY="auto">
        {children}
      </AccordionPanel>
    </AccordionItem>
  );
}

// The contact block: one sentence, one button that opens the visitor's email
// app, and the address written out so it can be copied if no email app is
// set up. `onDark` is for the phone layout, where it sits on the dark photo.
function ContactBlock({ onDark = false }: { onDark?: boolean }) {
  const { t } = useT();
  const textColor = onDark ? 'whiteAlpha.800' : 'fg.muted';
  return (
    <VStack
      spacing={4}
      align={{ base: 'flex-start', md: 'center' }}
      textAlign={{ base: 'left', md: 'center' }}
    >
      <Text color={textColor}>{t('home.contactText')}</Text>
      <Button as="a" href={`mailto:${CONTACT_EMAIL}`} borderRadius="full" px={8}>
        {t('home.emailUs')}
      </Button>
      <Text fontFamily="mono" fontSize="xs" color={textColor}>
        {CONTACT_EMAIL}
      </Text>
    </VStack>
  );
}

// The row of partner logos. It is told which logos failed to load (a file that
// is not there yet) so the parent can leave them out.
function PartnerLogos({
  partners,
  onFail,
}: {
  partners: typeof PARTNERS;
  onFail: (file: string) => void;
}) {
  return (
    <Flex wrap="wrap" gap={5} align="center" justify={{ base: 'flex-start', md: 'center' }}>
      {partners.map((p) => (
        <Flex
          key={p.file}
          bg={p.plate === 'dark' ? '#111311' : 'white'}
          // A dark tile on the dark band needs a faint edge to stay visible.
          border="1px solid"
          borderColor={p.plate === 'dark' ? 'whiteAlpha.300' : 'transparent'}
          borderRadius="lg"
          px={5}
          py={3}
          h={{ base: '76px', md: '96px' }}
          align="center"
          justify="center"
        >
          <Image
            src={`/images/partners/${p.file}`}
            alt={p.name}
            maxH={{ base: '52px', md: '68px' }}
            maxW={{ base: '170px', md: '220px' }}
            objectFit="contain"
            onError={() => onFail(p.file)}
          />
        </Flex>
      ))}
    </Flex>
  );
}

export default function HomePage() {
  const { t } = useT();
  // Logos whose file could not be loaded; they are not shown.
  const [failedLogos, setFailedLogos] = useState<string[]>([]);
  const partners = PARTNERS.filter((p) => !failedLogos.includes(p.file));
  const onLogoFail = (file: string) =>
    setFailedLogos((list) => (list.includes(file) ? list : [...list, file]));

  return (
    <Box>
      {/* Dramatic hero: full-width photo with oversized type layered over it.
          Three layers, listed top to bottom in the backgroundImage below:
            1. a fade into the dark page color at the bottom edge,
            2. a left-to-right shade so the headline stays readable,
            3. the photo itself.
          The hero looks the same in light and dark mode on purpose: it is a
          photo, and the text on it is always light. A plain `style` is used
          because Chakra's backgroundImage prop can't take gradients plus a
          url() together. */}
      <Box
        color="white"
        position="relative"
        overflow="hidden"
        display="flex"
        // Phones: exactly one screen minus the nav (about 67px tall), so the
        // page itself never scrolls. `svh` is the height that is really
        // visible, with the browser's address bar showing. The overflowY
        // is only a safety net for very small screens.
        h={{ base: 'calc(100svh - 67px)', md: 'auto' }}
        minH={{ md: '100vh' }}
        overflowY={{ base: 'auto', md: 'hidden' }}
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(17,19,17,0) 65%, #111311 100%), linear-gradient(90deg, rgba(10,12,10,0.88) 0%, rgba(10,12,10,0.55) 55%, rgba(10,12,10,0.30) 100%), url('${HERO_IMAGE}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <Container
          maxW="1200px"
          flex={1}
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
          gap={{ base: 3, md: 10 }}
          py={{ base: 4, md: 12 }}
        >
          {/* Oversized headline. clamp(min, preferred, max) lets the type
              scale with the screen width: about 3.2rem on a phone, up to
              10rem on a big monitor. */}
          <Heading
            as="h1"
            color="mint.200"
            textTransform="uppercase"
            fontSize={{
              // On phones the size is also limited by the screen HEIGHT
              // (svh), so the headline can't push the rest off the screen.
              base: 'clamp(2.4rem, min(12vw, 8svh), 10rem)',
              md: 'clamp(3.2rem, 12vw, 10rem)',
            }}
            lineHeight="0.92"
            // Full width, and never break INSIDE a word: the longest word
            // ("VOETBALTALENT", about 5.8 times the font size wide) must stay
            // on one line. The sizes above are chosen so it always fits.
            maxW="100%"
            overflowWrap="normal"
            wordBreak="normal"
            sx={{ hyphens: 'none' }}
          >
            {t('home.heroTitle')}
          </Heading>

          <Flex
            direction={{ base: 'column', md: 'row' }}
            align={{ base: 'flex-start', md: 'flex-end' }}
            justify="space-between"
            gap={{ base: 8, md: 12 }}
          >
            <Text
              fontFamily="mono"
              fontSize="xs"
              textTransform="uppercase"
              letterSpacing="wider"
              color="whiteAlpha.800"
              maxW="260px"
              order={{ base: 2, md: 1 }}
              display={{ base: 'none', md: 'block' }}
            >
              {t('home.tagline')}
            </Text>

            <Box
              maxW={{ base: '100%', md: '340px' }}
              pb={{ md: 2 }}
              order={{ base: 1, md: 2 }}
            >
              <Text
                fontFamily="mono"
                fontSize="xs"
                textTransform="uppercase"
                letterSpacing="widest"
                color="mint.200"
                mb={3}
              >
                {t('home.ageLabel')}
              </Text>
              <Text fontSize={{ base: 'sm', md: 'lg' }} color="whiteAlpha.900" mb={{ base: 3, md: 6 }}>
                {t('home.intro')}
              </Text>
              <HStack spacing={3} wrap="wrap">
                <Button
                  as={RouterLink}
                  to="/register"
                  size="lg"
                  bg="emerald.500"
                  color="white"
                  borderRadius="full"
                  px={7}
                  fontFamily="mono"
                  fontSize="xs"
                  textTransform="uppercase"
                  letterSpacing="wider"
                  _hover={{ bg: 'emerald.600' }}
                >
                  {t('home.ctaRegister')}
                </Button>
                <Button
                  as={RouterLink}
                  to="/login"
                  size="lg"
                  bg="whiteAlpha.200"
                  color="white"
                  borderRadius="full"
                  px={7}
                  fontFamily="mono"
                  fontSize="xs"
                  textTransform="uppercase"
                  letterSpacing="wider"
                  _hover={{ bg: 'whiteAlpha.300' }}
                >
                  {t('home.ctaLogin')}
                </Button>
              </HStack>
            </Box>
          </Flex>

          {/* Phones only: the rest of the page is a short list of rows that
              open when tapped, sitting on top of the photo at the bottom of
              the hero, so the whole phone page is one screen. The dark,
              blurred panel behind keeps the text readable over the photo.
              From md up this is hidden and the full sections below show. */}
          <Accordion
            allowToggle
            display={{ base: 'block', md: 'none' }}
            bg="blackAlpha.600"
            borderRadius="lg"
            px={4}
            sx={{ backdropFilter: 'blur(6px)' }}
          >
            <MobileRow title={t('home.howItWorks')}>
              <VStack spacing={4} align="stretch">
                {STEPS.map((s) => (
                  <Box key={s.n}>
                    <Text fontWeight="bold" color="mint.200">
                      {s.n} · {t(s.title)}
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.800">
                      {t(s.body)}
                    </Text>
                  </Box>
                ))}
              </VStack>
            </MobileRow>
            <MobileRow title={t('home.whatWeDo')}>
              <VStack spacing={4} align="stretch">
                {SERVICES.map((s) => (
                  <Box key={s.title}>
                    <Text fontWeight="bold" color="mint.200">
                      {t(s.title)}
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.800">
                      {t(s.body)}
                    </Text>
                  </Box>
                ))}
              </VStack>
            </MobileRow>
            {partners.length > 0 && (
              <MobileRow title={t('home.partners')}>
                <PartnerLogos partners={partners} onFail={onLogoFail} />
              </MobileRow>
            )}
            <MobileRow title={t('home.contact')}>
              <ContactBlock onDark />
            </MobileRow>
          </Accordion>

          {/* Phones only: a one-line footer at the very bottom of the hero.
              (The full footer further down is hidden on phones.) */}
          <Flex
            display={{ base: 'flex', md: 'none' }}
            justify="space-between"
            align="center"
            gap={3}
            fontFamily="mono"
            fontSize="2xs"
            color="whiteAlpha.700"
          >
            <Link href={`mailto:${CONTACT_EMAIL}`} color="mint.200" noOfLines={1}>
              {CONTACT_EMAIL}
            </Link>
            <Link as={RouterLink} to="/privacy" color="mint.200" flexShrink={0}>
              {t('home.privacyShort')}
            </Link>
            <Text flexShrink={0}>&copy; {new Date().getFullYear()}</Text>
          </Flex>
        </Container>
      </Box>

      {/* How it works: one statement, three numbered steps. */}
      <Box bg="bg.page" py={{ base: 14, md: 20 }} display={{ base: 'none', md: 'block' }}>
        <Container maxW="1000px">
          <Box textAlign="center" mb={{ base: 10, md: 14 }}>
            <Eyebrow>{t('home.howItWorks')}</Eyebrow>
            <Heading
              as="h2"
              fontSize={{ base: '3xl', md: '5xl' }}
              textTransform="uppercase"
              lineHeight="1.05"
              color="accent"
              maxW="720px"
              mx="auto"
            >
              {t('home.howTitle')}
            </Heading>
          </Box>
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={10}>
            {STEPS.map((s) => (
              <Step key={s.n} n={s.n} title={t(s.title)} body={t(s.body)} />
            ))}
          </SimpleGrid>
        </Container>
      </Box>

      {/* What we do — photo cards. Hidden on phones, as before. */}
      <Box bg="bg.alt" py={{ base: 12, md: 20 }} display={{ base: 'none', md: 'block' }}>
        <Container maxW="1100px">
          <Box mb={10}>
            <Eyebrow>{t('home.whatWeDo')}</Eyebrow>
            <Heading
              as="h2"
              fontSize={{ md: '4xl' }}
              textTransform="uppercase"
              color="accent"
            >
              {t('home.servicesTitle')}
            </Heading>
          </Box>
          <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} spacing={6}>
            {SERVICES.map((s) => (
              <ServiceCard key={s.title} image={s.image} title={t(s.title)} body={t(s.body)} />
            ))}
          </SimpleGrid>
        </Container>
      </Box>

      {/* Partner logos. A dark band in light and dark mode alike, so the white
          ProAgent logo always shows. Hidden on phones (they get a row in the
          list under the hero) and when no logo file could be loaded. */}
      {partners.length > 0 && (
        <Box bg="ink.500" py={{ base: 10, md: 14 }} display={{ base: 'none', md: 'block' }}>
          <Container maxW="1000px">
            <Box textAlign="center" mb={8}>
              <Eyebrow color="mint.200">{t('home.partners')}</Eyebrow>
            </Box>
            <PartnerLogos partners={partners} onFail={onLogoFail} />
          </Container>
        </Box>
      )}

      {/* Big closing call-to-action. Same in both modes (it's a brand band). */}
      <Box
        bgGradient="linear(to-r, brand.700, brand.500)"
        color="white"
        textAlign="center"
        py={{ base: 14, md: 20 }}
        px={4}
        display={{ base: 'none', md: 'block' }}
      >
        <Heading
          as="h2"
          fontSize={{ base: '3xl', md: '5xl' }}
          textTransform="uppercase"
          color="mint.200"
          mb={3}
        >
          {t('home.ctaTitle')}
        </Heading>
        <Text mb={7} color="whiteAlpha.900">
          {t('home.ctaBody')}
        </Text>
        <Button
          as={RouterLink}
          to="/register"
          size="lg"
          bg="mint.200"
          color="ink.500"
          borderRadius="full"
          px={10}
          fontFamily="mono"
          fontSize="xs"
          textTransform="uppercase"
          letterSpacing="wider"
          _hover={{ bg: 'mint.100' }}
        >
          {t('home.ctaButton')}
        </Button>
      </Box>

      <Box bg="bg.page" py={{ base: 12, md: 20 }} display={{ base: 'none', md: 'block' }}>
        <Container maxW="900px">
          <Box textAlign="center" mb={8}>
            <Eyebrow>{t('home.getInTouch')}</Eyebrow>
            <Heading
              as="h2"
              fontSize={{ base: '3xl', md: '4xl' }}
              textTransform="uppercase"
              color="accent"
            >
              {t('home.contact')}
            </Heading>
          </Box>
          <ContactBlock />
        </Container>
      </Box>

      {/* Footer: shown at every size. It keeps a visible contact address on
          phones, where the long Contact section is collapsed. A link to a
          privacy policy page belongs here once that page exists. */}
      <Box
        as="footer"
        bg="ink.500"
        color="white"
        textAlign="center"
        py={8}
        px={4}
        display={{ base: 'none', md: 'block' }}
      >
        <Link
          href={`mailto:${CONTACT_EMAIL}`}
          fontFamily="mono"
          fontSize="xs"
          color="mint.200"
          display="block"
          mb={2}
        >
          {CONTACT_EMAIL}
        </Link>
        <Link
          as={RouterLink}
          to="/privacy"
          fontFamily="mono"
          fontSize="xs"
          color="mint.200"
          display="block"
          mb={2}
        >
          {t('home.privacyFooter')}
        </Link>
        <Text fontFamily="mono" fontSize="xs" color="gray.400">
          &copy; {new Date().getFullYear()} {AGENCY_NAME}
        </Text>
      </Box>
    </Box>
  );
}
