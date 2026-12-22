import { useQuery } from '@tanstack/react-query';
import {
  Accordion,
  Avatar,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Badge,
  Box,
  Heading,
  Text,
} from '@chakra-ui/react';
import { api } from '../api';
import { ageFrom } from '../lib/player';
import PlayerProfileView from '../components/PlayerProfileView';

// Admin-only page: this calls the admin-authenticated endpoint and shows
// every player regardless of status, not just approved ones. The route
// this is mounted on is wrapped in <ProtectedRoute allowedRole="admin">
// in App.tsx, and the backend's AdminAuthGuard enforces it independently
// of whatever the frontend does. Read-only: admins review players here,
// players edit their own profile.
export default function DirectoryPage() {
  const { data: players, isLoading } = useQuery({
    queryKey: ['admin-players', 'all'],
    queryFn: () => api.adminListPlayers(),
  });

  if (isLoading) return <p>Loading players…</p>;
  if (!players?.length) return <p>No player profiles yet.</p>;

  return (
    <Box>
      <Heading as="h1" size="lg" mb={5}>
        Player Directory
      </Heading>
      {/* Each row is a one-line summary; click it to open the full CV. */}
      <Accordion allowMultiple>
        {players.map((p) => (
          <AccordionItem key={p.id} bg="bg.surface" borderRadius="md" mb={3} border="1px solid" borderColor="line">
            <AccordionButton py={4}>
              <Avatar size="md" name={p.fullName} src={p.avatarUrl} mr={3} />
              <Box flex={1} textAlign="left">
                <Text fontWeight="bold">{p.fullName}</Text>
                <Text fontSize="sm" color="fg.muted">
                  {p.positions[0]} · {ageFrom(p.dateOfBirth)} yrs · {p.nationality} ·{' '}
                  {p.currentClub.name}
                </Text>
              </Box>
              <Badge mr={3}>{p.status}</Badge>
              <AccordionIcon />
            </AccordionButton>
            <AccordionPanel pb={5}>
              <PlayerProfileView player={p} />
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </Box>
  );
}
