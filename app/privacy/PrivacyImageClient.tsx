"use client";

import React from "react";
import CertificateEmbed from "../components/CertificateEmbed";

type Props = {
  src: string;
  name?: string;
};

export default function PrivacyImageClient({ src, name = "Privacy Policy" }: Props) {
  return <CertificateEmbed src={src} name={name} />;
}
