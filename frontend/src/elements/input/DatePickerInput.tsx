// plugged.host: a day without a time (the sale's peak day), like DateTimePicker
import { DatePickerInputProps, DatePickerInput as MantineDatePickerInput } from '@mantine/dates';
import { forwardRef } from 'react';
import { makeComponentHookable } from 'shared';

import '@mantine/dates/styles.css';

const DatePickerInput = forwardRef<HTMLButtonElement, DatePickerInputProps>(({ className, ...rest }, ref) => {
  return (
    <MantineDatePickerInput
      ref={ref}
      className={className}
      placeholder={typeof rest.label === 'string' ? rest.label : undefined}
      {...rest}
    />
  );
});

export default makeComponentHookable(DatePickerInput);
