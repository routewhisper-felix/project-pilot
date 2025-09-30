"use client";
import { useEffect } from 'react';
import { stackClientApp } from '@/stack';

export default function SignOutPage() {
  useEffect(() => {
    stackClientApp.redirectToSignOut();
  }, []);
  return null;
}
