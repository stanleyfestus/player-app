import { Box, Button, Heading, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { useT } from '../i18n';

// Shown for any URL that doesn't match a route (see the path="*" route in
// App.tsx). Without it, a mistyped address renders an empty page.
export default function NotFoundPage() {
  const { t } = useT();
  return (
    <Box textAlign="center" py={{ base: 10, md: 20 }}>
      <Text
        fontFamily="mono"
        fontSize="sm"
        letterSpacing="0.2em"
        textTransform="uppercase"
        color="fg.muted"
      >
        {t('nf.code')}
      </Text>
      <Heading as="h1" size="2xl" mt={2} mb={4}>
        {t('nf.title')}
      </Heading>
      <Text color="fg.muted" mb={8}>
        {t('nf.body')}
      </Text>
      <Button as={RouterLink} to="/">
        {t('nf.home')}
      </Button>
    </Box>
  );
}
