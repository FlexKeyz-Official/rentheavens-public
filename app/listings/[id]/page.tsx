type ListingPageProps = {
  params: {
    id: string;
  };
};

export default function ListingPage({ params }: ListingPageProps) {
  return (
    <div>
      Dynamic Listing Page for ID: {params.id}
    </div>
  );
}
