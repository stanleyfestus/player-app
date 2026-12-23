import { useState } from 'react';
import {
  Button,
  Input,
  InputGroup,
  InputRightElement,
  type InputProps,
} from '@chakra-ui/react';
import { useT } from '../i18n';

// A password box with a Show / Hide button on its right edge. Use it
// anywhere a password is typed. It takes the same props as Chakra's Input
// (value, onChange, autoComplete, ...) and is meant to sit inside a
// FormControl, which supplies the label and the error message.
export default function PasswordInput(props: InputProps) {
  const [show, setShow] = useState(false);
  const { t } = useT();

  return (
    <InputGroup>
      {/* `type` comes after {...props} on purpose, so it always follows the
          Show/Hide state. `pr` keeps long passwords from running under the
          button. */}
      <Input {...props} type={show ? 'text' : 'password'} pr="4.5rem" />
      <InputRightElement width="4.5rem">
        <Button
          h="1.75rem"
          size="sm"
          variant="ghost"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? t('common.hidePassword') : t('common.showPassword')}
          aria-pressed={show}
        >
          {show ? t('common.hide') : t('common.show')}
        </Button>
      </InputRightElement>
    </InputGroup>
  );
}
