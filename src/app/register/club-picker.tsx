'use client';

import { useState } from 'react';

type Club = {
  id: string;
  name: string;
  location: string;
};

export default function ClubPicker({ clubs }: { clubs: Club[] }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');

  const matches = clubs.filter(club =>
    `${club.name} ${club.location}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  ).slice(0, 8);

  return (
    <div className="space-y-2">
      <label htmlFor="club-search" className="block">
        Find your club
      </label>

      <input
        id="club-search"
        type="search"
        value={query}
        onChange={e => {
          setQuery(e.target.value);
          setSelected('');
        }}
        placeholder="Search by school or club name"
        className="w-full rounded border p-3"
      />

      <fieldset className="max-h-64 overflow-y-auto rounded border">
        <legend className="sr-only">Select your club</legend>
        {matches.map(club => (
          <label
            key={club.id}
            className={`flex cursor-pointer items-center gap-3 border-b p-3 text-sm ${
              selected === club.id ? 'bg-muted' : ''
            }`}
          >
            <input
              type="radio"
              name="teamId"
              value={club.id}
              required
              checked={selected === club.id}
              onChange={() => setSelected(club.id)}
            />
            <span>
              <span className="block font-medium">{club.name}</span>
              {club.location && (
                <span className="text-xs text-muted-foreground">
                  {club.location}
                </span>
              )}
            </span>
          </label>
        ))}

        {!matches.length && (
          <p className="p-4 text-sm text-muted-foreground">
            No matching clubs. Try another school name.
          </p>
        )}
      </fieldset>

      <label className="flex items-center gap-3 p-2 text-sm">
        <input
          type="radio"
          name="teamId"
          value="new"
          required
          checked={selected === 'new'}
          onChange={() => setSelected('new')}
        />
        I don&apos;t see my club
      </label>

      {selected === 'new' && (
        <div className="space-y-3">
          <label className="block text-sm">
            School and club name
            <input name="clubName" required maxLength={200}
              className="mt-2 w-full rounded border p-3" />
          </label>
          <label className="block text-sm">
            City and state
            <input name="clubLocation" required maxLength={200}
              className="mt-2 w-full rounded border p-3" />
          </label>
        </div>
      )}
    </div>
  );
}
