# Things learned while making this project on client side and worth writing a blog about

- Stale closures in react
- Understanding `useEffect` more in depth

# How to handle protected routes and redirection once logged in

- Login for the first time and get the access and refresh tokens --> Done
- Once we are logged in make the UI redirect to the dashboard page (Redirect it using react-router) --> In-Progress
- If the access token is expired then the backend will handle in creating a new access token if the refresh token is still valid
- If both the access and refresh tokens are not valid then redirect the user back to the login page.

# Some important points about the access & refresh tokens

- The access token will be stored in a react context --> Done
- We will have to build a `refresh` route to refresh the access token or refetch the access token in case the user closes the application or hard refreshes the application --> Done

# Search Result Component dropdown

- Type the user name in the search input
- Use debouncing to delay the api-request
- Once the user stops timing and does not type for atleast 2 seconds, then hit the api-request
- Once the api-request is hit show all the users filtered by the DB through the search query
- The api-request needs to be a get-request and the query needs to be sent via URL params

# How does the friend request work (From one individual to another individual)

- Click on the person whom you want to send the request
- Get the id of both the requester and the receiver
- From the receiver's end scan the table and fetch all the requests based on the requester id
- If the requester id is the same as the user id then that means we are the requester and if not then that means we are on the receiver end
- Based on whether the receiver accepts it or not, change the request.
- The requester and the receiver id's will be the id's of the one who sent the request and the one who will receive the request respectively
- If the requester and receiver id are same then that means the user is trying to send a request to itself. If that is the case then simply throw an error stating that it is not possible

# How to view all the requests

- Write a get request that fetches all the request for the loggedin users.
- Filter out the requests based on the pending and accepted requests.
- Send the filtered requests as responses to the users.
- We will send the request everytime an add-request is clicked.

# Accept friend request

- User clicks on the notification icon
- A `/friend-requests` get request is sent to fetch all the pending requests
- If the user click on accept / reject btn, a patch request for `/friend-requests/:id` api is sent updating the status
- If the request is accepted, we send a request to the server fetching all the requests that are accepted which signifies all the friends.

## How to handle send and receive message

- When I as sender send a message the receiver receives that message from their end.
- I need to render the message as sender from my end and receiver from their end.
- The base prototype UI is working but there are a few bugs.
- I need to design an API which fetches all the previous chats from the database.
- Everytime a new message is sent, the UI should render new chat bubble components instead of re-rendering in the same exisiting bubbles
- And need to figure out a way to show the previous messages in a way that seems like the users have interacted in this way instead of the entire chats displayed as a list in bubbles without forming a coherent conversations.

### How to handle sending documents and images as messages

- When the send an image button is clicked, an api request should be sent first which uploads the selected image to cloudinary
- After the image is uploaded in cloudinary, the generated URL is sent as a message to the user along with whatever message is added

## How to initiate a video call between two people

- When the user clicks on the video call button, they should be redirected to a new route which is a dedicated page for the video call.
- The user and the joinee should be joining a room from where it will be broadcasted that the call has been initiated.
- After the users have joined the room, we have to setup the signaling server using peerjs where instead of streaming the SDP packets, we will be sharing the custom data in the form of peerID between the two users.
- After that we will try to stream the camera and audio feed using the native javascript functionalities provided by the browser APIs
- Once the caller is able to stream their data, we will initiate a call from caller's end using the call method from the peerjs library
- And we will also configure from the joinee's end to be able to receive the call.
- But before add we will also add a feature where the joinee has the option to reject the call. To implement that we will simply not join the room and broadcast this to the caller and then come back to the chat page and display a modal or a component that shows that the joinee rejected the call.

### Bugs encountered while implementing video call rooms feature

- So far the data is being updated on the receiver end when a call is initiated by the caller. --> Fixed
- But the data from the callers end remains unchanged, so I may have to dispatch methods from the caller side as well so that the data is in sync for both caller and joinee. --> Fixed
- Once the joinee accepts both the caller and joinee should be redirected to the room where the call will take place. --> Fixed
- Another minor bug is that when the user declines a call, a reset call state action is dispatched which resets the entire call state. Now the problem is that the rooms also get resetted in the process so have to find a way to prevent that or use it in a way so that if the user is already in a call and is receiving call from another user then the other user should be notified that the user is already in a call please call later as a notification. Basically, a user should be able to join only one call at a time and should be able to join another call when the first call has been finished.

### Implementing actual video calling feature

- The first thing that needs to be done is simple, first create the local peerjs server on the backend server --> Done
- After that we should receive the connection event. When we get the connection event or 'open' event in this case, we want to then emit an event and join the room where the actual call will take place.
- After joining the room, we wait for the joinee to join the room while we are streaming our own video and audio streams. When they join the room, immediately initate a call event to them.
- And from the joinee's side, emit the answer event that streams their audio and video.
- When we press the end call button, the caller and joinee should be removed from the room and their peers should be destroyed and redirected to the chat page.
