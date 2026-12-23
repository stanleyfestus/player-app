import { Box, Button, Heading, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';

// Shown for any URL that doesn't match a route (see the path="*" route in
// App.tsx). Without it, a mistyped address renders an empty page.
export default function NotFoundPage() {
  return (
    <Box textAlign="center" py={{ base: 10, md: 20 }}>
      <Text
        fontFamily="mono"
        fontSize="sm"
        letterSpacing="0.2em"
        textTransform="uppercase"
        color="fg.muted"
      >
        Error 404
      </Text>
      <Heading as="h1" size="2xl" mt={2} mb={4}>
        Page not found
      </Heading>
      <Text color="fg.muted" mb={8}>
        The page you are looking for does not exist or has moved.
      </Text>
      <Button as={RouterLink} to="/">
        Back to home
      </Button>
    </Box>
  );
}
