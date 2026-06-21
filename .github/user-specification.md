# Event Management SaaS - User Specification

## Overview

The Event Management SaaS is a multi-tenant platform designed to help clubs and organizations manage events, registrations, payments, attendance, communications, and post-event feedback through a single integrated system. The platform is intended to support hiking clubs and similar organizations but is designed to be flexible enough to support a wide range of event-based activities.

Each club operates as an independent tenant within the platform. Clubs maintain their own events, locations, leaders, registrations, pricing structures, indemnities, branding, and reporting data. Data is completely isolated between tenants.

The platform focuses on simplifying event administration while allowing participants to register quickly and easily. Registration does not require a user account, allowing occasional attendees and guests to participate without creating credentials. At the same time, registered users can save their details and manage linked attendees to streamline future registrations.

The system integrates with existing external services for authentication, payments, and image management rather than implementing those capabilities directly.

## Club Management

Each club maintains its own profile within the platform. Club administrators are responsible for configuring locations, creating events, assigning leaders, managing registrations, reviewing reports, and maintaining indemnity documents.

A club may define its own event pricing structures, event visibility rules, locations, parking requirements, and event content. Each club operates independently and has no visibility into the data belonging to other clubs.

Club administrators are authenticated through the external authentication platform and are granted permissions through role assignments managed by the club.

## User Accounts

The platform supports both anonymous registrations and authenticated users.

Anonymous users may register directly for events without creating an account. They simply complete the registration form, provide attendee information, complete payment where required, and receive confirmation.

Authenticated users access the platform through the external authentication service. Once authenticated, users can maintain a profile containing commonly used attendee information and can create linked attendee records such as spouses, children, or friends. These linked attendees exist solely for convenience during registration and do not possess their own login credentials.

User accounts are optional and are not required for participation in events.

## Locations

Locations represent places where events occur. Locations are reusable entities that may be associated with multiple events over time.

A location contains a name, description, directions, GPS coordinates, parking instructions, parking payment rules, and one or more indemnity documents. Locations may also contain images managed through the external Imaginary service.

Parking rules are maintained at the location level so that event organizers do not need to repeatedly configure the same information for recurring venues. Some locations may require no parking information, while others may require vehicle registration details or parking fees.

Locations may contain one or more indemnity documents. These indemnities automatically become applicable to events associated with the location.

## Event Management

Events are created manually by club administrators. The system does not provide recurring events or event templates.

Each event contains descriptive information including its title, summary, detailed description, meeting instructions, date, start time, end time, location, pricing information, event images, indemnities, capacity limits, WhatsApp group invitation link, Google Photos album link, and assigned leaders.

Events may be configured as either public or unlisted. Public events appear within public event listings and calendars. Unlisted events can only be accessed through their direct registration link.

Events may be free or paid. When fees apply, separate member and guest pricing can be configured. Pricing is calculated per attendee rather than per registration.

Events may contain one or more event-specific indemnities. These indemnities are combined with any indemnities associated with the selected location. As a result, a single event may have multiple indemnity documents that participants must acknowledge.

Events remain editable throughout their lifecycle. Administrators and assigned leaders may update event information even after registrations have begun. Historical registration data must remain unchanged when event details are modified.

Events move through a simple lifecycle consisting of Draft, Published, Closed, Completed, and Cancelled states.

## Event Leaders

An event may have multiple leaders assigned to it. All leaders assigned to an event possess the same permissions and responsibilities.

Assigned leaders may view registrations, access attendee information, export attendance registers, review event feedback, and manage event content according to permissions granted by the club.

Leader assignments are event-specific. A user only gains leader privileges for events to which they have been assigned.

## Registration Process

Every event receives a unique public registration link. Anyone with access to the link may register for the event regardless of whether they possess an account.

The registration process begins when a participant opens the registration link and enters the booking information. A registration consists of a single booking that may contain one or more attendees.

The booking contact provides the primary contact information for the registration. The registration then contains one or more attendee records representing the people who will attend the event.

Each attendee contains a first name, surname, email address, mobile number, optional membership number, and an indication of whether the attendee is a minor.

Membership numbers are not validated by the system. The presence or absence of a membership number determines whether member pricing or guest pricing is applied.

Capacity is calculated using attendee counts rather than registration counts. If an event contains fifty available places and a registration contains four attendees, four spaces are consumed.

Registrations may be placed onto a waiting list when an event reaches capacity. Waiting-list registrations do not consume event capacity. When capacity becomes available, waiting-list registrations may be promoted to confirmed registrations.

A registration progresses through Pending Payment, Confirmed, Waitlisted, and Cancelled states.

## Pricing and Payments

Events may define separate member and guest pricing values.

Pricing is calculated independently for each attendee. Attendees with membership numbers receive member pricing. Attendees without membership numbers receive guest pricing.

The platform integrates with the external Payments service. Payment processing, payment security, transaction handling, and financial settlement are delegated entirely to that service.

When a paid registration is submitted, the system creates a payment request through the Payments service. Once payment is successfully completed and confirmed, the registration becomes confirmed and capacity is allocated.

No automatic refunds are processed by the platform. If a participant cancels, capacity is released but any refund decisions remain the responsibility of the club.

All payment references and payment statuses are retained for reporting and audit purposes.

## Parking Management

Locations define how parking is handled.

Some locations require no parking information. Some locations require vehicle registration details. Other locations require parking payments either through the event registration process or through an external parking provider.

When vehicle information is required, the registration process captures vehicle registration details. These details become available to leaders and administrators and are included on attendance registers.

Parking requirements are inherited from the selected location.

## Images and Media

The platform integrates with the external Imaginary service for image management.

Events may contain one or more images including banners, thumbnails, and supporting images. Locations may also contain images.

The platform stores image references and metadata rather than the image files themselves.

Each event may additionally contain a Google Photos album link that participants can use to upload and view photographs related to the event.

## Communications

The platform provides email-based notifications for registration confirmations, payment confirmations, waiting-list promotions, cancellations, and event reminders.

Each event may contain a WhatsApp invitation link that participants can use to join the event discussion group. The platform does not directly integrate with WhatsApp messaging services and does not send WhatsApp messages.

Communication history relating to registrations and notifications is retained for audit and support purposes.

## Attendance Registers

The system generates attendance registers in PDF format.

Attendance registers contain the event information, location details, assigned leaders, attendee information, membership indicators, minor indicators, vehicle information where applicable, and references to the indemnities associated with the event.

The register is intended to be printed and physically signed at the event.

Attendance registers serve as the official record of attendance and participation.

## Indemnities

Indemnities may exist at both the location level and the event level.

When a participant registers for an event, all applicable indemnities are associated with that registration. This ensures that the system can determine exactly which indemnity documents applied to a participant at the time of registration.

Changes to indemnity documents after registration must not affect historical registrations.

The attendance register includes references to all applicable indemnities.

## Ratings and Feedback

After an event has been completed, participants may submit feedback.

Feedback consists of an event rating, a leader rating, a location rating, and optional free-text comments.

Ratings provide clubs with insight into event quality, leader performance, and venue suitability. Historical ratings are aggregated and made available through reporting interfaces.

## Reporting

The platform provides reporting capabilities for administrators and leaders.

Reports include event attendance statistics, registration summaries, payment summaries, waiting-list activity, location usage, event popularity, leader participation, and rating trends.

Attendance registers may be regenerated at any time from historical data.

Reports are available only to authorized users within the club that owns the data.

## External Service Integration

Authentication is provided through the external Auth service. User identities, login processes, and access tokens are managed by that service.

Payment processing is provided through the external Payments service. Payment requests, payment confirmation callbacks, and payment status tracking are integrated into the registration workflow.

Image management is provided through the external Imaginary service. Event and location images are referenced using image identifiers supplied by that platform.

The Event Management SaaS acts as the orchestration layer that combines these external capabilities into a single event management experience while maintaining ownership of event, location, registration, attendance, and feedback data.
