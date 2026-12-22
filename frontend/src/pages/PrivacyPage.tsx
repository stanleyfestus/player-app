import type { ReactNode } from 'react';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Heading,
  Link,
  ListItem,
  Text,
  UnorderedList,
  VStack,
} from '@chakra-ui/react';
import {
  AGENCY_LEGAL_DETAILS,
  AGENCY_NAME,
  CONTACT_EMAIL,
  PRIVACY_IS_DRAFT,
  PRIVACY_LAST_UPDATED,
} from '../config/site';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box as="section">
      <Heading as="h2" size="md" mb={3} color="accent">
        {title}
      </Heading>
      <VStack align="stretch" spacing={3}>
        {children}
      </VStack>
    </Box>
  );
}

// The privacy policy. The text below is written from what this app really
// does (its database fields, its hosting, what it stores in the browser).
// If the app changes, for example a new field or a new service, update the
// matching section here too.
export default function PrivacyPage() {
  return (
    <Box>
      <Heading as="h1" size="xl" mb={2}>
        Privacy policy
      </Heading>
      <Text color="fg.muted" mb={6}>
        Last updated: {PRIVACY_LAST_UPDATED}
      </Text>

      {PRIVACY_IS_DRAFT && (
        <Alert status="warning" borderRadius="md" mb={6}>
          <AlertIcon />
          <AlertDescription>
            Draft: this text has not yet been reviewed by a legal professional.
          </AlertDescription>
        </Alert>
      )}

      <VStack align="stretch" spacing={8}>
        <Section title="1. Who we are">
          <Text>
            {AGENCY_NAME} ("we", "us") runs this website and the player
            platform on it. We decide why and how your personal data is used,
            which makes us the "controller" under the General Data Protection
            Regulation (GDPR).
          </Text>
          {AGENCY_LEGAL_DETAILS && <Text>{AGENCY_LEGAL_DETAILS}</Text>}
          <Text>
            For any question about your data, write to{' '}
            <Link href={`mailto:${CONTACT_EMAIL}`} color="accent">
              {CONTACT_EMAIL}
            </Link>
            .
          </Text>
        </Section>

        <Section title="2. What data we collect">
          <Text>When you register and build your profile, we store:</Text>
          <UnorderedList spacing={1} pl={2}>
            <ListItem>Account details: your email address and your password. The password is stored only in scrambled (hashed) form; we cannot read it.</ListItem>
            <ListItem>Personal details: full name, date of birth, nationality, and an optional phone number and profile photo.</ListItem>
            <ListItem>Football details: positions, preferred foot, current and previous clubs, career statistics, height and weight, a short bio, links to your highlight videos and social media, and whether you are available for transfer.</ListItem>
            <ListItem>Administrative details: when you confirmed that you are 18 or older, the review status of your profile (pending, approved or rejected), and when the profile was created and last changed.</ListItem>
          </UnorderedList>
          <Text>
            Most of this you enter yourself. Only the registration fields are
            required; the rest is optional and you choose what to add.
          </Text>
          <Text>
            Like most websites, our servers keep technical logs of requests
            (for example the time and your IP address) to keep the service
            secure and to find faults. We use your IP address briefly to
            limit repeated login attempts.
          </Text>
        </Section>

        <Section title="3. Why we use your data, and on what basis">
          <UnorderedList spacing={1} pl={2}>
            <ListItem>To create your account, review your profile and let you manage it. Basis: taking the steps you ask for before and when providing our service (GDPR Art. 6(1)(b)).</ListItem>
            <ListItem>To present approved player profiles to football clubs, scouts and similar organisations as part of our agency services. Basis: our service to you, and where required your consent (Art. 6(1)(a)), which you can withdraw at any time.</ListItem>
            <ListItem>To keep the platform secure and prevent misuse, including the age check. Basis: our legitimate interest in a safe service (Art. 6(1)(f)).</ListItem>
          </UnorderedList>
          <Text>We do not sell your data, and we do not use it for advertising.</Text>
        </Section>

        <Section title="4. Who can see your data">
          <UnorderedList spacing={1} pl={2}>
            <ListItem>Our own team: administrators can see your full profile in order to review and manage it. Other players cannot see your profile.</ListItem>
            <ListItem>Football clubs, scouts and similar organisations: only for profiles we have approved, and only as part of our services to you.</ListItem>
            <ListItem>Our service providers ("processors"): the company that hosts the platform and its database. They may process data only on our instructions.</ListItem>
          </UnorderedList>
        </Section>

        <Section title="5. Age limit">
          <Text>
            The platform is only for people aged 18 or older. We check the
            date of birth you enter and you must confirm your age when you
            register. If we find that someone under 18 has registered, we
            delete the profile.
          </Text>
        </Section>

        <Section title="6. Where your data is stored">
          <Text>
            Your data is stored on servers in the European Union (the
            Netherlands). Our hosting provider is a company that may be
            based outside the EU. Where data could be transferred outside the
            European Economic Area, we rely on safeguards required by the
            GDPR, such as the European Commission's standard contractual
            clauses.
          </Text>
        </Section>

        <Section title="7. How long we keep your data">
          <Text>
            We keep your profile for as long as your account exists. You can
            delete your account yourself at any time from the My Profile page:
            this erases your profile and your data from our database.
          </Text>
          <Text>
            Our hosting provider keeps backup copies of the database for a
            limited time, up to about three months. A deleted profile can
            therefore remain in those backups until they expire. Backups are
            used only to restore the service after a failure.
          </Text>
        </Section>

        <Section title="8. Your rights">
          <Text>Under the GDPR you have the right to:</Text>
          <UnorderedList spacing={1} pl={2}>
            <ListItem>access the data we hold about you;</ListItem>
            <ListItem>correct it (you can edit most of it yourself on the My Profile page);</ListItem>
            <ListItem>have it erased (use "Delete my profile" on the My Profile page);</ListItem>
            <ListItem>restrict or object to some uses of it;</ListItem>
            <ListItem>receive your data in a portable format;</ListItem>
            <ListItem>withdraw consent at any time, where we rely on consent.</ListItem>
          </UnorderedList>
          <Text>
            To use a right that the website does not offer directly, write to{' '}
            <Link href={`mailto:${CONTACT_EMAIL}`} color="accent">
              {CONTACT_EMAIL}
            </Link>
            . We aim to answer within one month. You also have the right to
            complain to your national data protection authority, for example
            the Autoriteit Persoonsgegevens in the Netherlands.
          </Text>
        </Section>

        <Section title="9. Security">
          <Text>
            Passwords are stored hashed. Connections to the site are
            encrypted. Access to profiles is limited to our administrators,
            and repeated login attempts are blocked. No system is perfectly
            secure, but we take reasonable measures to protect your data.
          </Text>
        </Section>

        <Section title="10. Cookies and browser storage">
          <Text>
            We do not use advertising or tracking cookies, and we do not use
            analytics. When you log in, your browser stores a login token and
            your email address so that you stay logged in, and it stores your
            choice of light or dark display. These are needed for the site to
            work as you expect, and they are removed when you log out (the
            display choice stays).
          </Text>
        </Section>

        <Section title="11. Changes to this policy">
          <Text>
            If we change this policy, we will update the date at the top of
            this page.
          </Text>
        </Section>
      </VStack>
    </Box>
  );
}
