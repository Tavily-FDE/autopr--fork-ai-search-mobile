# AI Search Engine Mobile App - Design Document

## Overview
A mobile-first AI-powered search engine that provides semantic search, web results, and AI-generated summaries. The app is designed for one-handed use on portrait orientation (9:16).

## Screen List

1. **Home Screen (Search Hub)**
   - Search bar at the top
   - Recent searches list
   - Quick action buttons (voice search, filters)

2. **Search Results Screen**
   - Search query display
   - AI-generated answer card (top)
   - Web search results list (below)
   - Loading states and error handling

3. **Result Detail Screen**
   - Full article preview
   - Source information
   - Share and save options

4. **Search History Screen**
   - List of recent searches
   - Clear history option
   - Saved results

## Primary Content and Functionality

### Home Screen
- **Search Input**: Large, accessible search bar with voice input support
- **Recent Searches**: Quick access to previous queries
- **Suggested Searches**: AI-powered search suggestions
- **Search Filters**: Toggle between web search, semantic search, and AI answers

### Search Results Screen
- **AI Answer Card**: 
  - Concise AI-generated summary at the top
  - Source attribution
  - "Read more" link to full sources
- **Web Results List**:
  - Title, snippet, URL, and favicon
  - Semantic relevance score
  - Tap to view full article
- **Loading State**: Skeleton loaders for results
- **Error State**: Retry button if search fails

### Result Detail Screen
- **Article Preview**: Full content or in-app browser view
- **Source Info**: Publication date, author, domain
- **Actions**: Share, save, open in browser

## Key User Flows

### Flow 1: Quick Search
1. User opens app → Home screen
2. Taps search bar → Types query
3. Hits search → Results screen loads
4. AI answer appears first, web results below
5. Taps result → Detail screen

### Flow 2: Voice Search
1. User taps microphone icon
2. Speaks query
3. App transcribes and searches
4. Results display as normal flow

### Flow 3: Refine Search
1. User sees results
2. Taps search bar → Modifies query
3. New results load with updated AI answer

## Color Choices

| Element | Light Mode | Dark Mode | Purpose |
|---------|-----------|-----------|---------|
| Primary | #0a7ea4 | #0a7ea4 | Search button, highlights |
| Background | #ffffff | #151718 | Screen background |
| Surface | #f5f5f5 | #1e2022 | Cards, containers |
| Foreground | #11181C | #ECEDEE | Primary text |
| Muted | #687076 | #9BA1A6 | Secondary text |
| Border | #E5E7EB | #334155 | Dividers, borders |
| Success | #22C55E | #4ADE80 | Success states |
| Error | #EF4444 | #F87171 | Error states |

## Technical Architecture

### Frontend (React Native + Expo)
- **State Management**: React Context + AsyncStorage for search history
- **API Client**: tRPC for backend communication
- **UI Framework**: NativeWind (Tailwind CSS)
- **Navigation**: Expo Router

### Backend (Node.js + Express)
- **Web Search API**: Integration with search provider (e.g., SerpAPI, Bing Search)
- **Semantic Search**: Vector embeddings and similarity search
- **AI Answer Generation**: LLM integration for summarization
- **Database**: PostgreSQL for storing search history and cached results

### Data Flow
1. User enters search query
2. Frontend sends to backend API
3. Backend:
   - Fetches web results from search API
   - Generates embeddings for semantic search
   - Uses LLM to create AI summary
   - Returns results to frontend
4. Frontend displays AI answer + web results

## Key Features

- **AI-Generated Answers**: Automatic summarization of search results
- **Semantic Search**: Find results by meaning, not just keywords
- **Web Search Integration**: Access to millions of web pages
- **Search History**: Track and revisit previous searches
- **Dark Mode**: Full dark mode support
- **Voice Search**: Speak to search (future enhancement)
- **Responsive Design**: Works on all mobile screen sizes

## Performance Considerations

- Cache search results locally
- Lazy load web results (infinite scroll)
- Optimize API calls to reduce latency
- Use compression for API responses
- Implement request debouncing for search input
