-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table (extends Auth)
create table profiles (
  id uuid references auth.users not null primary key,
  email text,
  username text,
  avatar_url text,
  role text default 'user' check (role in ('user', 'admin')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for profiles
alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone."
  on profiles for select
  using ( true );

create policy "Users can insert their own profile."
  on profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update own profile."
  on profiles for update
  using ( auth.uid() = id );

-- Deals table
create table deals (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  description text,
  price text, -- Store as text to handle currency symbols or ranges easily for display
  profit_link text not null, -- The converted affiliate link
  original_link text, -- The raw link provided by user
  image_url text,
  merchant_url text, -- Extracted domain/merchant name
  platform text check (platform in ('flipkart', 'amazon', 'myntra', 'other')),
  posted_by uuid references profiles(id),
  deal_type text check (deal_type in ('user_direct', 'user_converted', 'admin')),
  clicks integer default 0,
  is_premium boolean default false,
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for deals
alter table deals enable row level security;

create policy "Deals are viewable by everyone."
  on deals for select
  using ( true );

create policy "Anyone can insert deals."
  on deals for insert
  with check ( true );

create policy "Anyone can update deals."
  on deals for update
  using ( true );

create policy "Anyone can delete deals."
  on deals for delete
  using ( true );

-- Function to handle new user signup
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, username)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
