import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, Button, Flex, Heading, HStack, Text } from '@chakra-ui/react';
import { api } from '../api';
import PlayerProfileView from '../components/PlayerProfileView';
import EditProfileForm from '../components/EditProfileForm';
import DeleteAccountDialog from '../components/DeleteAccountDialog';
import { useT, type TKey } from '../i18n';

// Which sentence to show for each review status.
const STATUS_KEYS: Record<string, TKey> = {
  PENDING: 'profile.status.PENDING',
  APPROVED: 'profile.status.APPROVED',
  REJECTED: 'profile.status.REJECTED',
};

export default function MyProfilePage() {
  const [editing, setEditing] = useState(false);
  const { t } = useT();

  // useQuery replaces the old useState+useEffect+loading dance: give it a
  // cache key ('my-profile') and a function that fetches the data, and it
  // tracks loading/error/data for you, plus caches the result so
  // navigating away and back doesn't necessarily re-fetch immediately.
  const { data: player, isLoading, isError } = useQuery({
    queryKey: ['my-profile'],
    queryFn: api.getMyProfile,
  });

  if (isLoading) return <p>{t('profile.loading')}</p>;
  if (isError || !player) return <p>{t('profile.loadError')}</p>;

  return (
    <Box>
      <Flex justify="space-between" align="center" mb={2} wrap="wrap" gap={3}>
        <Heading as="h1" size="lg">
          {editing ? t('profile.editTitle') : t('profile.title')}
        </Heading>
        {!editing && (
          <HStack spacing={3} wrap="wrap">
            <Button onClick={() => setEditing(true)}>{t('profile.edit')}</Button>
            <DeleteAccountDialog />
          </HStack>
        )}
      </Flex>
      {!editing && (
        <Text mb={5} color="fg.muted">
          {player.status in STATUS_KEYS ? t(STATUS_KEYS[player.status]) : ''}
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
