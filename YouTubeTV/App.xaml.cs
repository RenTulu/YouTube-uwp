using Windows.ApplicationModel.Activation;
using Windows.UI.ViewManagement;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;

namespace YouTubeTV
{
    sealed partial class App : Application
    {
        public App()
        {
            InitializeComponent();
            // "Auto" lets the Xbox show its on-screen pointer for web content. "WhenRequested" only
            // shows it if a control asks for it, and none of ours do, so no pointer appears.
            RequiresPointerMode = ApplicationRequiresPointerMode.WhenRequested;
        }

        protected override void OnLaunched(LaunchActivatedEventArgs e)
        {
            var frame = Window.Current.Content as Frame;
            if (frame == null)
            {
                frame = new Frame();
                Window.Current.Content = frame;
            }
            if (frame.Content == null)
            {
                frame.Navigate(typeof(MainPage), e.Arguments);
            }

            // Fill the whole TV screen (no overscan margin) on Xbox.
            ApplicationViewScaling.TrySetDisableLayoutScaling(true);
            ApplicationView.GetForCurrentView().SetDesiredBoundsMode(ApplicationViewBoundsMode.UseCoreWindow);

            Window.Current.Activate();
        }
    }
}
