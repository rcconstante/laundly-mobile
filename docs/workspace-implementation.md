# Workspace implementation checklist

## Starting audit

- Mobile had local owner branches, loads, customers, pricing, machines, sales, and saved profiles. The owner storage key and old records needed compatibility.
- Customer and rider destinations were blank outside Profile. Staff and attendants had no role navigation.
- Authentication and password recovery were preview forms without verification, account recovery, or session services.
- The original owner model recorded full payments, tracked four status values, and had no branch records for bookings, riders, stock, shifts, expenses, or support.
- Web had public chrome and legal templates with no workspace or customer portal.
- The mobile logo row stayed above the scroll container and had an exit control in addition to the existing Profile sign-out.

## Delivered frontend workflows

- [x] Home-only scrollable mobile header and owner branch shortcut, sign-out in Profile, and five mobile tab sets. Web has a responsive workspace shell and additional platform admin navigation.
- [x] Business and branch setup, branch settings, switching, customer invitations and QR codes, and per-person staff and rider invitations.
- [x] Order intake, editing received orders, pricing, estimated completion, photos, status history, batch updates, claim stubs, split payments, cancellation, and refunds.
- [x] Machines, load assignment, countdown timers, maintenance, customer and service directories, stock movements, expenses, and cash reconciliation.
- [x] Customer shop joining, bookings and rescheduling, order tracking, saved addresses, branch inbox, and support tickets.
- [x] Rider assignment, pickup and delivery, confirmation and photo proof, map directions, cash collection, and handover.
- [x] Staff intake, claim lookup, and shift cash tools. Attendant task and machine workflow, status updates, and completed history.
- [x] Web public tracking and booking, local platform admin actions, and plan selection with simulated limits.
- [x] Date-filtered sales and expenses, branch comparison and breakdowns, CSV export and system print-to-PDF.

## Data and integration

The mobile adapter retains `laundly.owner.v1`. Added records are optional for compatibility with previously saved data. The web adapter has its own browser storage, and the two applications carry matching copies of the portable TypeScript domain model, Zod validation, and service interfaces.

Booking acceptance creates the order and booking link together. Confirming a rider handover applies the collected amount up to the linked order’s outstanding balance as a cash payment. The handover record preserves the full amount collected for reconciliation. Rider changes require a matching assignment, and branch actions check preview membership or owner workspace scope. Public tracking, invitations, role selection, and the admin console are local demonstration paths. The stored IDs and invitation codes are demo values. Production links and invitations need unguessable server-signed tokens, revocation, and expiry.

Next integration work is to connect the authentication and command interfaces to server-side tenant enforcement. Use authenticated business and branch membership, server-generated record IDs, fixed-precision currency, transactional updates, and command idempotency. Connect uploads, push and email notifications, payments, and branch subscriptions through the corresponding ports. Connect offline synchronization to durable writes and conflict handling. Exports and receipt data should come from the authorized server view.

## Verification

- Web lint, TypeScript, production build, and six domain regression tests passed. The tests exercise legacy records, branch isolation, amount calculations, split payments, rider assignment and cash handover, machine timers, inventory, and cash shifts.
- Mobile lint and TypeScript passed. Expo exported Android, iOS, and web bundles successfully.
- Chrome exercised the production web and Expo web export through booking, rider assignment, delivery, remittance, and claim lookup. It also checked role navigation, mobile signup and local verification, remembered email, password recovery, mobile sign-out and header visibility, desktop reports, and narrow web navigation. The web route check requested all 50 registered role destinations and verified that the client finance URL renders the not-found screen.

## Remaining product work

- Business branding upload, guided onboarding, detailed operating schedules, receipt customization, and broader notification settings.
- Loyalty, reviews, recurring customer accounts, self-service account deletion, reorder and customer transaction downloads.
- Staff attendance scheduling, fine-grained permissions, load and incident reporting, deeper staff and machine analytics, and digital release acknowledgments.
- Live rider location, route optimization and ETAs, delivery distance, and push notification integration.
- Subscription invoices, payment and renewal lifecycle, expirations, plan comparison, and richer platform usage monitoring and audit.
- Cross-device public tracking and booking, synchronized messaging, verified email and password recovery, production billing, and platform-level security monitoring.
- Hardware verification for camera scanning, system printing, and native behavior on iOS and Android.
