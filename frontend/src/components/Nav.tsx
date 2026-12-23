import type { ReactNode } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Box,
  Flex,
  HStack,
  Link as ChakraLink,
  Image,
  Button,
  IconButton,
  useColorMode,
  useDisclosure,
} from '@chakra-ui/react';
import { api } from '../api';
import { useT } from '../i18n';
import LanguageSwitch from './LanguageSwitch';
import { useAuthStore } from '../store/authStore';
import { AGENCY_NAME } from '../config/site';

function initialsFrom(email: string) {
  // Cheap, good-enough avatar: first letter of the email, plus the first
  // letter after a '.' or '_' if there is one (e.g. "alex.doe@x.com" -> AD).
  const name = email.split('@')[0];
  const parts = name.split(/[._-]/).filter(Boolean);
  const initials = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
  return initials.toUpperCase();
}

// The nav bar follows the color mode (white in light, near-black in dark), so
// its buttons use the "fg.main" text color, which is the opposite of the bar:
// light on the dark bar, dark on the white bar. The built-in whiteAlpha
// color scheme used to be here and was nearly invisible in dark mode.
const navButtonProps = {
  variant: 'outline',
  color: 'fg.main',
  borderColor: 'fg.muted',
  _hover: { bg: 'bg.alt' },
} as const;

// One place for the look of every nav link: small, uppercase, monospace.
// (The text in the page stays normal case; the uppercase is only CSS.)
function NavLink({
  to,
  onClick,
  children,
}: {
  to: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <ChakraLink
      as={RouterLink}
      to={to}
      onClick={onClick}
      fontFamily="mono"
      fontSize="xs"
      textTransform="uppercase"
      letterSpacing="wider"
      color="fg.main"
      _hover={{ color: 'accent', textDecoration: 'none' }}
    >
      {children}
    </ChakraLink>
  );
}

// The red number next to "Admin Dashboard": how many profiles are waiting for
// review. It is its own component so that only a logged-in admin ever makes
// the request. Re-checked every minute, and when the tab is focused again.
function PendingBadge() {
  const { data } = useQuery({
    queryKey: ['admin-pending-count'],
    queryFn: api.adminPendingCount,
    refetchInterval: 60_000,
  });
  if (!data?.count) return null; // nothing waiting (or not loaded yet): show nothing
  return (
    <Badge
      ml={2}
      colorScheme="red"
      variant="solid"
      borderRadius="full"
      px={2}
      aria-label={`${data.count} waiting for review`}
    >
      {data.count}
    </Badge>
  );
}

// Nav reads from the Zustand store instead of localStorage directly. The
// difference matters: this component re-renders automatically the instant
// login()/logout() is called anywhere in the app, because it's subscribed
// to the store — it doesn't have to wait for some unrelated re-render to
// happen to "notice" the change, the way reading localStorage directly
// would.
export default function Nav() {
  const role = useAuthStore((s) => s.role);
  const email = useAuthStore((s) => s.email);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const { t } = useT();

  // useColorMode gives the current mode ('light' | 'dark') and a function
  // that flips it. Chakra also saves the choice, so it survives a reload.
  const { colorMode, toggleColorMode } = useColorMode();

  // isOpen only matters below the md breakpoint — the responsive display
  // props below make the link list ignore it entirely on wider screens.
  const { isOpen, onToggle, onClose } = useDisclosure();

  const handleLogout = () => {
    const wasAdmin = role === 'admin';
    logout();
    onClose();
    navigate(wasAdmin ? '/admin' : '/login');
  };

  return (
    <Box
      as="nav"
      bg="bg.nav"
      color="fg.main"
      px={{ base: 4, md: 5 }}
      py={3}
      borderBottom="1px solid"
      borderColor="line"
    >
      <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
        <ChakraLink as={RouterLink} to="/" onClick={onClose} aria-label={t('nav.home')}>
          <Image
            src="/favicon.png"
            alt={`${AGENCY_NAME} logo`}
            boxSize="2.6rem"
            objectFit="contain"
            borderRadius="full"
            // The logo is white on transparent, so it needs a dark circle
            // behind it to show on the white light-mode nav bar.
            bg="#111311"
            p="2px"
          />
        </ChakraLink>

        {/* Toggle + hamburger sit together. `order` moves the group to the
            far right on wide screens, after the link list. */}
        <HStack spacing={2} order={{ base: 1, md: 3 }}>
          <LanguageSwitch />
          <IconButton
            aria-label={colorMode === 'dark' ? t('nav.toLight') : t('nav.toDark')}
            onClick={toggleColorMode}
            {...navButtonProps}
            size="sm"
            borderRadius="full"
            icon={<Box as="span">{colorMode === 'dark' ? '☀' : '☾'}</Box>}
          />
          <IconButton
            aria-label={t('nav.menu')}
            aria-expanded={isOpen}
            onClick={onToggle}
            display={{ base: 'inline-flex', md: 'none' }}
            {...navButtonProps}
            size="sm"
            icon={<Box as="span">☰</Box>}
          />
        </HStack>

        <Flex
          order={2}
          direction={{ base: 'column', md: 'row' }}
          align={{ base: 'stretch', md: 'center' }}
          display={{ base: isOpen ? 'flex' : 'none', md: 'flex' }}
          gap={{ base: 3, md: 6 }}
          w={{ base: 'full', md: 'auto' }}
          flex={{ md: 1 }}
        >
          {role === null && (
            <>
              <NavLink to="/register" onClick={onClose}>
                {t('nav.register')}
              </NavLink>
              <NavLink to="/login" onClick={onClose}>
                {t('nav.playerLogin')}
              </NavLink>
              <NavLink to="/admin" onClick={onClose}>
                {t('nav.admin')}
              </NavLink>
            </>
          )}

          {role === 'player' && (
            <NavLink to="/profile" onClick={onClose}>
              {t('nav.profile')}
            </NavLink>
          )}

          {role === 'admin' && (
            <>
              <NavLink to="/players" onClick={onClose}>
                Player Directory
              </NavLink>
              <NavLink to="/admin/dashboard" onClick={onClose}>
                Admin Dashboard
                <PendingBadge />
              </NavLink>
            </>
          )}

          {role !== null && (
            <Flex
              align="center"
              gap={3}
              ml={{ md: 'auto' }}
              w={{ base: 'full', md: 'auto' }}
              justify={{ base: 'space-between', md: 'flex-start' }}
            >
              {email && (
                <Flex
                  align="center"
                  justify="center"
                  w="1.8rem"
                  h="1.8rem"
                  borderRadius="full"
                  bg="brand.500"
                  color="white"
                  fontSize="0.75rem"
                  fontWeight="bold"
                  title={email}
                  flexShrink={0}
                >
                  {initialsFrom(email)}
                </Flex>
              )}
              <Button
                size="sm"
                {...navButtonProps}
                onClick={handleLogout}
              >
                {t('nav.logout')}
              </Button>
            </Flex>
          )}
        </Flex>
      </Flex>
    </Box>
  );
}
