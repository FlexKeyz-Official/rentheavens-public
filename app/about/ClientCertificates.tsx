"use client";

import React from "react";
import CertificateEmbed from "../components/CertificateEmbed";

type Props = {
  certFiles: string[];
};

export default function ClientCertificates({ certFiles }: Props) {
  return (
    <div className="space-y-8">
      {certFiles.map((file) => (
        <CertificateEmbed
          key={file}
          src={`/certs/${file}`}
          name={file.replace(/[-_]/g, " ").replace(/\.[^/.]+$/, "")} 
        />
      ))}
    </div>
  );
}
