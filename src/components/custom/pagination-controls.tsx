"use client";

import {
	Pagination,
	PaginationContent,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationNext,
	PaginationPrevious,
} from "@components/ui/pagination";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import * as React from "react";

const DOTS = "...";

interface PaginationControlsProps {
	currentPage: number;
	totalPages: number;
	onChange: (page: number) => void;
}

export function PaginationControls({ currentPage, totalPages, onChange }: PaginationControlsProps) {
	const canGoBack = currentPage > 1;
	const canGoForward = currentPage < totalPages;

	const pageNumbers: (number | typeof DOTS)[] = React.useMemo(() => {
		if (totalPages <= 7) {
			return Array.from({ length: totalPages }, (_, i) => i + 1);
		}

		const left = Math.max(2, currentPage - 1);
		const right = Math.min(totalPages - 1, currentPage + 1);

		const pages: (number | typeof DOTS)[] = [1];

		if (left > 2) {
			pages.push(DOTS);
		}

		for (let i = left; i <= right; i++) {
			pages.push(i);
		}

		if (right < totalPages - 1) {
			pages.push(DOTS);
		}

		pages.push(totalPages);
		return pages;
	}, [currentPage, totalPages]);

	if (totalPages <= 1) return null;

	return (
		<Pagination>
			<PaginationContent>
				<PaginationItem>
					<PaginationPrevious
						onClick={() => {
							if (!canGoBack) return;
							onChange(currentPage - 1);
						}}
					>
						<ChevronLeftIcon className="h-4 w-4" />
					</PaginationPrevious>
				</PaginationItem>
				{pageNumbers.map((page, i) => {
					if (page === DOTS) {
						return (
							// biome-ignore lint/suspicious/noArrayIndexKey: ellipsis position is stable
							<PaginationItem key={i}>
								<PaginationEllipsis />
							</PaginationItem>
						);
					}
					return (
						// biome-ignore lint/suspicious/noArrayIndexKey: page order is deterministic and stable
						<PaginationItem key={i}>
							<PaginationLink
								href="#"
								isActive={page === currentPage}
								onClick={(e) => {
									e.preventDefault();
									onChange(page);
								}}
							>
								{page}
							</PaginationLink>
						</PaginationItem>
					);
				})}
				<PaginationItem>
					<PaginationNext
						onClick={() => {
							if (!canGoForward) return;
							onChange(currentPage + 1);
						}}
					>
						<ChevronRightIcon className="h-4 w-4" />
					</PaginationNext>
				</PaginationItem>
			</PaginationContent>
		</Pagination>
	);
}
