import {Contacts, Movie, Session, Ticket} from "./api.ts";

export type Modals = 'schedule' | 'places' | 'basket' | 'contacts' | 'success';

export interface AppState {
    films: Movie[];
    selectedFilm: string | null;
    schedule: Session[];
    selectedSession: string | null;
    basket: Ticket[];
    contacts: Contacts;
    modal: Modals | null;
    message: string;
    isError: boolean;
}

export type Actions =
    | { type: 'setFilms', payload: Movie[] }
    | { type: 'selectFilm', payload: string }
    | { type: 'setSchedule', payload: Session[] }
    | { type: 'selectSession', payload: string }
    | { type: 'addToBasket', payload: string }
    | { type: 'removeFromBasket', payload: string }
    | { type: 'setContacts', payload: Contacts }
    | { type: 'setError', payload: string }
    | { type: 'openModal', payload: Modals }
    | { type: 'closeModal' }
    | { type: 'clearBasket' };

export const initialState: AppState = {
    films: [],
    selectedFilm: null,
    schedule: [],
    selectedSession: null,
    basket: [],
    contacts: {
        email: '',
        phone: ''
    },
    modal: null,
    message: '',
    isError: false
};

export const getTicketKey = ({ film, session, row, seat }: Ticket): string =>
    JSON.stringify([film, session, row, seat]);

const removeTicket = (state: AppState, key: string): AppState => {
    return {
        ...state,
        basket: state.basket.filter(ticket => getTicketKey(ticket) !== key)
    };
}

const addTicket = (state: AppState, place: string): AppState => {
    const session = state.schedule.find(
        session => session.film === state.selectedFilm && session.id === state.selectedSession
    );
    if (!session) return state;

    const [row, seat] = place.split(':').map(Number);
    const ticket: Ticket = {
        film: session.film,
        session: session.id,
        daytime: session.daytime,
        day: session.day,
        time: session.time,
        row,
        seat,
        price: session.price
    };
    const key = getTicketKey(ticket);
    if (state.basket.some(item => getTicketKey(item) === key)) {
        return removeTicket(state, key);
    }
    return { ...state, basket: [...state.basket, ticket] };
}

export const validateContacts = (contacts: Contacts): string => {
    const errors = [];
    if (contacts.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contacts.email)) {
        errors.push('Некорректный email');
    }
    const phone = contacts.phone.replace(/[\s()-]/g, '');
    if (contacts.phone && !/^(?:\+?7|8)\d{10}$/.test(phone)) {
        errors.push('Некорректный телефон');
    }

    return errors.join('; ');
}

export function appReducer(state: AppState, action: Actions): AppState {
    switch (action.type) {
        case 'setFilms':
            return {
                ...state,
                films: action.payload,
                selectedFilm: action.payload[0]?.id ?? null
            };
        case 'selectFilm':
            return {
                ...state,
                selectedFilm: action.payload,
                selectedSession: state.selectedFilm === action.payload ? state.selectedSession : null
            };
        case 'setSchedule':
            return {
                ...state,
                schedule: action.payload,
                modal: 'schedule'
            };
        case 'selectSession':
            return {
                ...state,
                selectedSession: action.payload
            };
        case 'addToBasket': return addTicket(state, action.payload);
        case 'removeFromBasket': return removeTicket(state, action.payload);
        case 'setContacts': {
            const message = validateContacts(action.payload);
            return {
                ...state,
                contacts: action.payload,
                message,
                isError: Boolean(message)
            };
        }
        case 'setError':
            return { ...state, message: action.payload, isError: true };
        case 'openModal':
            return {
                ...state,
                modal: action.payload
            };
        case 'closeModal':
            return {
                ...state,
                modal: null
            };
        case 'clearBasket':
            return {
                ...state,
                selectedSession: null,
                basket: [],
                message: '',
                isError: false
            };
    }
    return state;
}
