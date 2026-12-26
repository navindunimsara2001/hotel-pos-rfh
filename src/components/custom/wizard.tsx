import { Button } from "@components/ui/button";
import { cn } from "cn";
import { ArrowLeft, ArrowRight } from "lucide-react";
import * as React from "react";

type StepId = string;

interface WizardContextValue {
	currentStepIndex: number;
	stepId: StepId;
	stepIds: StepId[];
	stepData: Record<StepId, unknown>;
	isFirstStep: boolean;
	goToNext: (handler?: () => Promise<unknown>) => void;
	goToPrevious: () => void;
	registerStep: (id: StepId) => () => void;
	getStepData: <T = unknown>(id: StepId) => T | undefined;
	reset: () => void;
}

const WizardContext = React.createContext<WizardContextValue | null>(null);

/**
 * Hook to access the shared wizard state (current step, completed steps and
 * the data each step stored when it completed).
 */
export function useWizard() {
	const context = React.useContext(WizardContext);
	if (!context) {
		throw new Error("useWizard must be used within a <Wizard.Root>");
	}
	return context;
}

export function useStep() {
	const context = React.useContext(WizardContext);
	if (!context) {
		throw new Error("useWizard must be used within a <Wizard.Root>");
	}

	return context;
}

interface WizardRootProps {
	children: React.ReactNode;
}

export function WizardRoot({ children }: WizardRootProps) {
	const [currentStepIndex, setCurrentStepIndex] = React.useState(0);
	const [stepIds, setStepIds] = React.useState<StepId[]>([]);
	const [stepData, setStepDataState] = React.useState<Record<StepId, unknown>>({});
	const [resetNo, setResetNo] = React.useState(0);

	const currentStepId = stepIds[currentStepIndex];
	const isFirstStep = currentStepIndex === 0;

	const registerStep = React.useCallback((id: StepId) => {
		setStepIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
		return () => {
			setStepIds((prev) => prev.filter((stepId) => stepId !== id));
		};
	}, []);

	const goToNext = React.useCallback(
		async (handler?: () => Promise<unknown>) => {
			if (handler) {
				try {
					const data = await handler();
					if (data !== undefined) {
						setStepDataState((prev) => ({ ...prev, [currentStepId]: data }));
					}
				} catch {
					return;
				}
			}
			setCurrentStepIndex((i) => (i + 1 < stepIds.length ? i + 1 : i));
		},
		[stepIds.length, currentStepId],
	);

	const goToPrevious = React.useCallback(() => {
		setCurrentStepIndex((i) => (i - 1 >= 0 ? i - 1 : 0));
	}, []);

	const reset = React.useCallback(() => {
		setCurrentStepIndex(0);
		setStepDataState({});
		setResetNo(new Date().getUTCMilliseconds());
	}, []);

	const value: WizardContextValue = {
		currentStepIndex,
		stepId: currentStepId,
		stepIds,
		stepData,
		isFirstStep,
		goToNext,
		goToPrevious,
		registerStep,
		getStepData: <T = unknown>(id: StepId) => stepData[id] as T | undefined,
		reset,
	};

	return (
		<WizardContext.Provider value={value}>
			<div key={resetNo} data-slot="wizard">
				{children}
			</div>
		</WizardContext.Provider>
	);
}

// --- Step-level header ---

interface WizardHeaderProps extends React.ComponentProps<"div"> {
	className?: string;
}

function WizardHeader({ className, ...props }: WizardHeaderProps) {
	return <div data-slot="wizard-header" className={cn("flex flex-col gap-1", className)} {...props} />;
}

function WizardTitle({ className, ...props }: React.ComponentProps<"h2">) {
	return <h2 data-slot="wizard-title" className={cn("text-lg font-semibold", className)} {...props} />;
}

function WizardDescription({ className, ...props }: React.ComponentProps<"p">) {
	return <p data-slot="wizard-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

interface WizardContentProps extends React.ComponentProps<"div"> {
	className?: string;
}

function WizardContent({ className, ...props }: WizardContentProps) {
	return <div data-slot="wizard-content" className={cn("flex-1", className)} {...props} />;
}

// --- Page ---

interface WizardPageProps {
	id: StepId;
	title?: string;
	description?: string;
	nextLabel?: string;
	canNext: boolean;
  isSummary?: boolean;
  isFirst?: boolean;
	onNext?: () => Promise<unknown>;
	children: React.ReactNode;
}

function WizardPage({
	id,
	title,
	description,
	nextLabel,
	canNext = false,
  isSummary = false,
	isFirst=false,
	onNext,
	children,
}: WizardPageProps) {
	const {currentStepIndex, stepIds, registerStep } = useWizard();
	// Register synchronously (before paint) so the first step is active on first render.
	React.useLayoutEffect(() => {
		const unregister = registerStep(id);
		return unregister;
	}, [registerStep, id]);

	const isActive =stepIds[currentStepIndex] === id || (!stepIds.length && isFirst);

	return (
		<React.Activity mode={isActive ? "visible" : "hidden"}>
			<div data-slot="wizard-page" className="space-y-6">
				{(title || description) && (
					<WizardHeader>
						{title && <WizardTitle>{title}</WizardTitle>}
						{description && <WizardDescription>{description}</WizardDescription>}
					</WizardHeader>
				)}
				<WizardContent>{children}</WizardContent>
				<Wizard.Footer canNext={canNext} isSummary={isSummary} onNext={onNext} nextLabel={nextLabel} />
			</div>
		</React.Activity>
	);
}

// --- Footer (step dots + nav buttons) ---

interface WizardFooterProps extends React.ComponentProps<"div"> {
	className?: string;
	nextLabel?: string;
	canNext: boolean;
	isSummary: boolean;
	onNext?: () => Promise<unknown>;
}

function WizardFooter({ className, nextLabel, canNext = false, isSummary, onNext, ...props }: WizardFooterProps) {
	const { currentStepIndex, stepIds, isFirstStep, goToNext, goToPrevious, reset } = useWizard();

	const handleNext = async () => {
		goToNext(onNext);
	};

	return (
		<div
			data-slot="wizard-footer"
			className={cn(
				"flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between",
				className,
			)}
			{...props}
		>
			<div className="flex gap-2">
				<Button type="button" variant="outline" onClick={goToPrevious} disabled={isFirstStep || isSummary}>
					<ArrowLeft />
					Back
				</Button>
				<Button type="button" variant="destructive" onClick={reset}>
					Reset
				</Button>
			</div>

			<div className="flex gap-1">
				{stepIds.map((stepId, index) => (
					<div
						key={stepId}
						className={[
							"size-1.5 rounded-full transition-colors",
							index <= currentStepIndex ? "bg-primary" : "bg-input",
						].join(" ")}
					/>
				))}
			</div>

			{isSummary ? (
				<span />
			) : (
				<Button onClick={handleNext} disabled={!canNext}>
					{nextLabel ?? "Next"}
					<ArrowRight />
				</Button>
			)}
		</div>
	);
}

export const Wizard = {
	Root: WizardRoot,
	Page: WizardPage,
	Header: WizardHeader,
	Title: WizardTitle,
	Description: WizardDescription,
	Content: WizardContent,
	Footer: WizardFooter,
};
