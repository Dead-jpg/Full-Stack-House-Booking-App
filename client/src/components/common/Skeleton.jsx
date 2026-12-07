import React from 'react';
import { cn } from '@/lib/utils';
export const Skeleton = ({ className, ...props }) => {
    return (<div className={cn('animate-pulse rounded-2xl bg-warm-200/80 dark:bg-ink-800/80', className)} {...props}/>);
};
