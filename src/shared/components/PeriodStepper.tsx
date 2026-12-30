import { HStack, IconButton, type IconButtonProps } from "@chakra-ui/react";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

const BUTTON_PROPS: IconButtonProps = {
  variant: "ghost",
  size: "xs",
  // The default hover color is darker than the addon in dark mode.
  _hover: { bg: "bg.emphasized" },
};

/** Keeps the same gap around the buttons on every side of the input addon. */
export const PERIOD_STEPPER_ADDON_PROPS = { px: "3px" };

interface PeriodStepperProps {
  /** What each step moves by, e.g. "month". */
  unit: string;
  onPrevious?: () => void;
  onNext?: () => void;
}

/** Previous and next buttons shown inside the period pickers. */
export default function PeriodStepper({
  unit,
  onPrevious,
  onNext,
}: PeriodStepperProps) {
  return (
    <HStack gap="3px">
      <IconButton
        {...BUTTON_PROPS}
        aria-label={`Previous ${unit}`}
        onClick={onPrevious}
      >
        <IconChevronLeft />
      </IconButton>
      <IconButton {...BUTTON_PROPS} aria-label={`Next ${unit}`} onClick={onNext}>
        <IconChevronRight />
      </IconButton>
    </HStack>
  );
}
