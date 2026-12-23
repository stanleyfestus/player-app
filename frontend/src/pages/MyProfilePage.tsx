import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, Button, Flex, Heading, HStack, Text } from '@chakra-ui/react';
import { api } from '../api';
import PlayerProfileView from '../components/PlayerProfileView';
import EditProfileForm from '../components/EditProfileForm';
import DeleteAccountDialog from '../components/DeleteAccountDialog';

const statusMessage: Record<string, string> = {
  PENDING: 'Your profile is still waiting for review.',
  APPROVED: 'Your profile is approved.',
  REJECTED: 'Your profile was not approved.',
};

export default function MyProfilePage() {
  const [editing, setEditing] = useState(false);

  // useQuery replaces the old useState+useEffect+loading dance: give it a
  // cache key ('my-profile') and a function that fetches the data, and it
  // tracks loading/error/data for you, plus caches the result so
  // navigating away and back doesn't necessarily re-fetch immediately.
  const { data: player, isLoading, isError } = useQuery({
    queryKey: ['my-profile'],
    queryFn: api.getMyProfile,
  });

  if (isLoading) return <p>Loading your profile…</p>;
  if (isError || !player) return <p>Could not load your profile.</p>;

  return (
    <Box>
      <Flex justify="space-between" align="center" mb={2} wrap="wrap" gap={3}>
        <Heading as="h1" size="lg">
          {editing ? 'Edit profile' : 'My Profile'}
        </Heading>
        {!editing && (
          <HStack spacing={3} wrap="wrap">
            <Button onClick={() => setEditing(true)}>Edit profile</Button>
            <DeleteAccountDialog />
          </HStack>
        )}
      </Flex>
      {!editing && (
        <Text mb={5} color="fg.muted">
          {statusMessage[player.status] ?? ''}
        </Text>
      )}
      <Box
        bg="bg.surface"
        border="1px solid"
        borderColor="line"
        borderRadius="xl"
        boxShadow="md"
        p={{ base: 5, md: 8 }}
        mt={editing ? 5 : 0}
      >
        {editing ? (
          <EditProfileForm
            player={player}
            onCancel={() => setEditing(false)}
            onSaved={() => setEditing(false)}
          />
        ) : (
          <PlayerProfileView player={player} />
        )}
      </Box>
    </Box>
  );
}
